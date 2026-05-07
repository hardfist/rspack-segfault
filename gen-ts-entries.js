// Generates N TS entries — feeds the SWC minifier enough varied AST to
// trigger the win32-arm64 segfault. Reliable threshold: N >= 2250.
const fs = require('fs');
const path = require('path');

const N = parseInt(process.env.RSPACK_REPRO_N, 10) || 2500;
const dir = path.resolve(__dirname, 'gen-ts');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const tpl = (i) => `
class A${i} {
	#x = ${i};
	static #n = 0;
	constructor(public tag: string) { A${i}.#n++; }
	bump(n = 1n): bigint { return BigInt(this.#x) + n + ${(i + 1) * 1000}n; }
	*gen(): Generator<number> { for (let j = 0; j < ${5 + (i % 7)}; j++) yield j ** 2 + this.#x; }
	async *agen(): AsyncGenerator<number> { yield* this.gen(); }
	get total(): number { return A${i}.#n; }
}

interface I${i}<T extends string = string> {
	readonly id: T;
	readonly value: number;
	readonly tags: ReadonlyArray<T>;
}

function make${i}<T extends string>(p: T, n: number): I${i}<T>[] {
	return Array.from({ length: n }, (_, j): I${i}<T> => ({
		id: \`\${p}-\${j}\` as T,
		value: j ** 2,
		tags: [p, \`t\${j}\` as T] as const
	}));
}

(async () => {
	const a = new A${i}('e${i}');
	const items = make${i}('p${i}', ${10 + (i % 13)});
	const out: number[] = [];
	for await (const v of a.agen()) out.push(v);
	const sum = items?.reduce((s, x) => s + (x?.value ?? 0), 0) ?? 0;
	const mailbox = items.find((x): x is I${i} => !!x.id)?.id ?? 'none';
	console.log('e${i}', JSON.stringify({ sum, mailbox, total: a.total, bump: a.bump(), out }).length);
})();
`;

for (let i = 0; i < N; i++) {
	fs.writeFileSync(path.join(dir, `e${i}.ts`), tpl(i));
}
console.log(`generated ${N} TS entries in ${dir}`);
