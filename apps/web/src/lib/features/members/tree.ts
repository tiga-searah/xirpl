/**
 * Flattens a nested class structure forest into a single list in pre-order traversal.
 * @param nodes Root nodes of the class structure forest.
 * @returns Flat array containing every node in traversal order.
 */
export function flattenStructure(nodes: StructureNode[]) {
	const result: StructureNode[] = [];
	for (const node of nodes) {
		result.push(node);
		if (node.children?.length) {
			result.push(...flattenStructure(node.children));
		}
	}
	return result;
}

/**
 * Collects the IDs of all descendants belonging to a target node in the structure forest.
 * @param roots Root nodes of the class structure forest.
 * @param targetId ID of the node whose descendants should be collected.
 * @returns Set of descendant node IDs (excluding `targetId` itself).
 */
export function collectDescendantIds(roots: StructureNode[], targetId: string) {
	const target = findNodeById(roots, targetId);
	const ids = new Set<string>();
	if (!target?.children?.length) {
		return ids;
	}

	const stack = [...target.children];
	while (stack.length > 0) {
		const current = stack.pop();
		if (!current || ids.has(current.id)) {
			continue;
		}
		ids.add(current.id);
		if (current.children?.length) {
			stack.push(...current.children);
		}
	}
	return ids;
}

/**
 * Groups real structure nodes into ordered organizational tiers (omitting empty tiers).
 * Never synthesizes placeholder cards for missing positions.
 * @param roots Root nodes returned by `GET /api/users/structure`.
 * @returns Non-empty tier definitions ordered from top leadership to remaining divisions.
 */
export function buildOrgTiers(roots: StructureNode[]): OrgTier[] {
	const flat = flattenStructure(roots);
	const pembimbing: StructureNode[] = [];
	const pimpinan: StructureNode[] = [];
	const wakil: StructureNode[] = [];
	const administrasi: StructureNode[] = [];

	for (const node of flat) {
		const title = normalizeTitle(node.title);
		if (isPembimbingTitle(title)) {
			pembimbing.push(node);
		} else if (isWakilTitle(title)) {
			wakil.push(node);
		} else if (isKetuaTitle(title)) {
			pimpinan.push(node);
		} else if (isAdministrasiTitle(title)) {
			administrasi.push(node);
		}
	}

	pembimbing.sort(comparePembimbing);
	pimpinan.sort(compareByOrderThenTitle);
	wakil.sort(compareByOrderThenTitle);
	administrasi.sort(compareAdministrasi);

	const candidates: OrgTier[] = [
		{ id: 'pembimbing', depth: 0, nodes: pembimbing },
		{ id: 'pimpinan', depth: 1, nodes: pimpinan },
		{ id: 'wakil', depth: 1, nodes: wakil },
		{ id: 'administrasi', depth: 2, nodes: administrasi },
	];

	return candidates.filter((tier) => tier.nodes.length > 0);
}

function normalizeTitle(title: string) {
	return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isPembimbingTitle(title: string) {
	return (
		title.includes('guru bk') ||
		title.includes('guru kkk') ||
		title.includes('wali kelas')
	);
}

function isWakilTitle(title: string) {
	return title.includes('wakil ketua');
}

function isKetuaTitle(title: string) {
	return title === 'ketua kelas' || title === 'ketua';
}

function isAdministrasiTitle(title: string) {
	return title.includes('sekretaris') || title.includes('bendahara');
}

function getPembimbingRank(title: string) {
	const normalized = normalizeTitle(title);
	if (normalized.includes('guru bk')) return 0;
	if (normalized.includes('guru kkk')) return 1;
	if (normalized.includes('wali kelas')) return 2;
	return 3;
}

function getAdministrasiRank(title: string) {
	const normalized = normalizeTitle(title);
	if (normalized.includes('sekretaris')) return 0;
	if (normalized.includes('bendahara')) return 1;
	return 2;
}

function compareByOrderThenTitle(a: StructureNode, b: StructureNode) {
	if (a.order !== b.order) return a.order - b.order;
	return a.title.localeCompare(b.title, 'id');
}

function comparePembimbing(a: StructureNode, b: StructureNode) {
	const rankDiff = getPembimbingRank(a.title) - getPembimbingRank(b.title);
	if (rankDiff !== 0) return rankDiff;
	return compareByOrderThenTitle(a, b);
}

function compareAdministrasi(a: StructureNode, b: StructureNode) {
	const rankDiff = getAdministrasiRank(a.title) - getAdministrasiRank(b.title);
	if (rankDiff !== 0) return rankDiff;
	return compareByOrderThenTitle(a, b);
}

function findNodeById(
	nodes: StructureNode[],
	targetId: string,
): StructureNode | null {
	for (const node of nodes) {
		if (node.id === targetId) {
			return node;
		}
		if (node.children?.length) {
			const found = findNodeById(node.children, targetId);
			if (found) {
				return found;
			}
		}
	}
	return null;
}

export interface StructureUserSummary {
	id: string;
	username: string;
	displayName: string;
	nis: string | null;
	role: 'student' | 'teacher' | 'admin';
	avatarUrl: string | null;
	profileColor: string | null;
}

export interface StructureNode {
	id: string;
	title: string;
	userId: string | null;
	parentId: string | null;
	order: number;
	createdAt?: string | Date;
	updatedAt?: string | Date;
	user?: StructureUserSummary | null;
	children?: StructureNode[];
}

export interface OrgTier {
	id: 'pembimbing' | 'pimpinan' | 'wakil' | 'administrasi';
	depth: number;
	nodes: StructureNode[];
}
