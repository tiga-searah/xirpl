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
