module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }],
    ['@babel/preset-react', { runtime: 'automatic' }],
    '@babel/preset-typescript',
  ],
  plugins: [function testViteEnv({ types: t }) {
    return { visitor: { MemberExpression(path) {
      const { object, property, computed } = path.node;
      if (!computed && t.isMetaProperty(object) && object.meta.name === 'import' &&
          object.property.name === 'meta' && t.isIdentifier(property, { name: 'env' })) {
        path.replaceWith(t.objectExpression([]));
      }
    } } };
  }],
};
