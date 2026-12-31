const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Fix for three-stdlib .cjs imports used by @react-three/drei
config.resolver.sourceExts.push('cjs');

// GLTF files are data assets, not JavaScript modules.
config.resolver.assetExts.push('gltf', 'bin');

// Ensure proper resolution for three.js ecosystem
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  three: require.resolve('three'),
};

module.exports = config;
