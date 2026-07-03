import { getType, PALETTE } from './catalog';
import type { Brick, BrickTypeId } from './types';

export interface BomLine {
	readonly typeId: BrickTypeId;
	readonly name: string;
	readonly part: string;
	readonly color: number;
	readonly colorName: string;
	readonly blColor: number;
	readonly count: number;
}

export function deriveBom(bricks: Iterable<Brick>): BomLine[] {
	const counts = new Map<string, { typeId: BrickTypeId; color: number; count: number }>();
	for (const b of bricks) {
		const key = `${b.type}/${b.color}`;
		const line = counts.get(key) ?? { typeId: b.type, color: b.color, count: 0 };
		line.count++;
		counts.set(key, line);
	}
	return [...counts.values()]
		.map(({ typeId, color, count }) => {
			const t = getType(typeId);
			const c = PALETTE[color] ?? PALETTE[0];
			return {
				typeId,
				name: t.name,
				part: t.part,
				color,
				colorName: c.name,
				blColor: c.bl,
				count
			};
		})
		.toSorted((a, b) => b.count - a.count);
}

export const bomToCsv = (bom: readonly BomLine[]): string =>
	['Part,Name,Color,Qty', ...bom.map((l) => `${l.part},"${l.name}",${l.colorName},${l.count}`)].join(
		'\n'
	);

/** BrickLink Wanted List XML — uploadable at bricklink.com/wantedXML.asp */
export const bomToWantedListXml = (bom: readonly BomLine[]): string =>
	[
		'<INVENTORY>',
		...bom.map(
			(l) =>
				`  <ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>${l.part}</ITEMID><COLOR>${l.blColor}</COLOR><MINQTY>${l.count}</MINQTY></ITEM>`
		),
		'</INVENTORY>'
	].join('\n');

export const bricklinkUrl = (l: BomLine): string =>
	`https://www.bricklink.com/v2/catalog/catalogitem.page?P=${l.part}#T=S&C=${l.blColor}`;
