// Repro 2: SwcJsMinimizerRspackPlugin mid-build crash on win32-arm64 + 2.0.1.
// Run `node gen-ts-entries.js` first.
const rspack = require('@rspack/core');
const path = require('path');
const fs = require('fs');

const genDir = path.resolve(__dirname, 'gen-ts');
if (!fs.existsSync(genDir)) {
	throw new Error("./gen-ts/ missing — run `node gen-ts-entries.js` first.");
}
const entry = Object.fromEntries(
	fs.readdirSync(genDir)
		.filter(f => f.endsWith('.ts'))
		.map(f => [f.replace(/\.ts$/, ''), `./gen-ts/${f}`])
);

module.exports = {
	mode: 'production',
	entry,
	output: {
		path: path.resolve(__dirname, 'dist'),
		filename: '[name].[contenthash].js',
		clean: true
	},
	module: {
		rules: [{
			test: /\.ts$/,
			use: {
				loader: 'ts-loader',
				options: { compilerOptions: { module: 'commonjs' } }
			}
		}]
	},
	resolve: { extensions: ['.ts', '.js'] },
	optimization: {
		minimize: true,
		minimizer: [new rspack.SwcJsMinimizerRspackPlugin()]
	}
};
