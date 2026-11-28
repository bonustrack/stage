const PRIMITIVE_LITERAL = new Set(['string', 'number', 'boolean', 'bigint']);
const WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'ParenthesizedExpression']);
const CONSTANT_CASE = /^[A-Z][A-Z0-9_]*$/;
const RUNTIME_MATCHER = /Called|Returned|Throw|^(resolves|rejects)$/;
const PURE_GLOBALS = new Set(['String', 'Number', 'Boolean']);
const PURE_STATICS = {
  Object: new Set(['keys', 'values', 'entries', 'hasOwn', 'fromEntries']),
  Array: new Set(['isArray', 'of']),
  JSON: new Set(['stringify']),
  Number: new Set(['isInteger', 'isFinite', 'isNaN']),
};
const PURE_METHODS = new Set([
  'map',
  'filter',
  'find',
  'findIndex',
  'some',
  'every',
  'includes',
  'indexOf',
  'join',
  'slice',
  'at',
  'flat',
  'flatMap',
  'concat',
  'toSorted',
  'sort',
  'toReversed',
  'reverse',
  'toLowerCase',
  'toUpperCase',
  'trim',
  'startsWith',
  'endsWith',
  'split',
]);

const unwrap = (node) => {
  let current = node;
  while (current && WRAPPERS.has(current.type)) current = current.expression;
  return current;
};

const findVariable = (scope, name) => {
  for (let current = scope; current; current = current.upper) {
    const variable = current.set.get(name);
    if (variable) return variable;
  }
  return null;
};

const expectCallOf = (node) => {
  let current = node.callee;
  while (current && current.type === 'MemberExpression') {
    if (current.property.type === 'Identifier' && RUNTIME_MATCHER.test(current.property.name)) return null;
    current = current.object;
  }
  if (current?.type !== 'CallExpression') return null;
  const callee = current.callee;
  if (callee.type === 'Identifier' && callee.name === 'expect') return current;
  return null;
};

const isInside = (node, container) => node.range[0] >= container.range[0] && node.range[1] <= container.range[1];

const staticName = (callee) =>
  callee.type === 'MemberExpression' && !callee.computed && callee.object.type === 'Identifier' && callee.property.type === 'Identifier'
    ? [callee.object.name, callee.property.name]
    : null;

const createChecker = (sourceCode, assertion) => {
  const seen = new Set();
  const constantFunctions = new Set();

  const isPrimitive = (node) => {
    const value = unwrap(node);
    if (!value) return false;
    if (value.type === 'Literal') return value.value === null || PRIMITIVE_LITERAL.has(typeof value.value) || 'regex' in value;
    if (value.type === 'TemplateLiteral') return value.expressions.every(isPrimitive);
    if (value.type === 'UnaryExpression') return isPrimitive(value.argument);
    if (value.type === 'BinaryExpression') return isPrimitive(value.left) && isPrimitive(value.right);
    return value.type === 'Identifier' && value.name === 'undefined';
  };

  const onlyAsserted = (variable, declarator) =>
    variable.references.every((reference) => isInside(reference.identifier, declarator) || isInside(reference.identifier, assertion));

  const isConstantBinding = (identifier) => {
    if (identifier.name === 'undefined') return true;
    const variable = findVariable(sourceCode.getScope(identifier), identifier.name);
    if (!variable || variable.defs.length !== 1 || seen.has(variable)) return false;
    const [definition] = variable.defs;
    if (definition.type === 'ImportBinding') return CONSTANT_CASE.test(identifier.name);
    if (definition.type === 'Parameter') return constantFunctions.has(definition.node);
    if (definition.type !== 'Variable' || definition.parent.kind !== 'const') return false;
    const init = definition.node.init;
    if (!init || variable.references.some((reference) => reference.isWrite() && reference.identifier !== definition.name)) return false;
    seen.add(variable);
    const constant = isConstant(init) && (isPrimitive(init) || onlyAsserted(variable, definition.node));
    seen.delete(variable);
    return constant;
  };

  const isConstantCallback = (node) => {
    if (node.type !== 'ArrowFunctionExpression' || node.async || node.body.type === 'BlockStatement') return false;
    constantFunctions.add(node);
    const constant = isConstant(node.body);
    constantFunctions.delete(node);
    return constant;
  };

  const isPureCall = (node) => {
    if (node.optional && node.callee.type !== 'MemberExpression') return false;
    const args = node.arguments.every((argument) => isConstantCallback(argument) || isConstant(argument));
    if (!args) return false;
    const callee = node.callee;
    if (callee.type === 'Identifier')
      return PURE_GLOBALS.has(callee.name) && !findVariable(sourceCode.getScope(callee), callee.name)?.defs.length;
    const named = staticName(callee);
    if (named && PURE_STATICS[named[0]]?.has(named[1])) return !findVariable(sourceCode.getScope(callee.object), named[0])?.defs.length;
    return (
      callee.type === 'MemberExpression' &&
      !callee.computed &&
      callee.property.type === 'Identifier' &&
      PURE_METHODS.has(callee.property.name) &&
      isConstant(callee.object)
    );
  };

  const isConstant = (node) => {
    const value = unwrap(node);
    if (!value) return true;
    switch (value.type) {
      case 'Literal':
        return true;
      case 'Identifier':
        return isConstantBinding(value);
      case 'TemplateLiteral':
        return value.expressions.every(isConstant);
      case 'UnaryExpression':
        return value.operator !== 'delete' && isConstant(value.argument);
      case 'BinaryExpression':
      case 'LogicalExpression':
        return isConstant(value.left) && isConstant(value.right);
      case 'ConditionalExpression':
        return isConstant(value.test) && isConstant(value.consequent) && isConstant(value.alternate);
      case 'ArrayExpression':
        return value.elements.every(isConstant);
      case 'SpreadElement':
        return isConstant(value.argument);
      case 'ObjectExpression':
        return value.properties.every((property) =>
          property.type === 'SpreadElement'
            ? isConstant(property)
            : !property.method &&
              property.kind === 'init' &&
              (!property.computed || isConstant(property.key)) &&
              isConstant(property.value),
        );
      case 'CallExpression':
        return isPureCall(value);
      case 'ChainExpression':
        return isConstant(value.expression);
      case 'MemberExpression':
        return value.object.type !== 'Super' && isConstant(value.object) && (!value.computed || isPrimitive(value.property));
      default:
        return false;
    }
  };

  return isConstant;
};

export default {
  meta: { name: 'tests' },
  rules: {
    'no-tautology': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Disallow assertions whose outcome is fixed when the test is written: the value under test and the expected value are both literals or constants, so no code runs.',
        },
        schema: [],
        messages: {
          tautology:
            'This assertion restates constants and runs no code, so it can never fail for a real bug. Assert on what a function returns or does with the constant instead, or delete it.',
        },
      },
      create(context) {
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        return {
          CallExpression(node) {
            const subject = expectCallOf(node);
            if (!subject?.arguments.length) return;
            const isConstant = createChecker(sourceCode, node);
            if (isConstant(subject.arguments[0]) && node.arguments.every(isConstant)) context.report({ node, messageId: 'tautology' });
          },
        };
      },
    },
  },
};
