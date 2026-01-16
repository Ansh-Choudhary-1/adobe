/**
 * Snapshot service for capturing design states
 * This runs in the document sandbox context
 */

class SnapshotService {
    constructor(editor) {
        this.editor = editor;
    }

    /**
     * Capture a snapshot of the current design
     * Returns the document structure (thumbnail is generated in UI context)
     */
    async captureSnapshot() {
        try {
            // Capture document structure as JSON
            const documentSnapshot = this.captureDocumentStructure();

            return {
                documentSnapshot
            };
        } catch (error) {
            console.error('Error capturing snapshot:', error);
            throw error;
        }
    }

    /**
     * Capture the document structure as a serializable format
     */
    captureDocumentStructure() {
        const root = this.editor.documentRoot;
        const snapshot = {
            timestamp: Date.now(),
            pages: []
        };

        // Iterate through pages
        for (const page of root.pages) {
            const pageData = {
                id: page.id,
                name: page.name,
                width: page.width,
                height: page.height,
                artboards: []
            };

            // Iterate through artboards
            for (const artboard of page.artboards) {
                // Capture children from artboard's children list (not allChildren which includes background)
                const artboardChildren = [];
                const childrenArray = Array.from(artboard.children);
                console.log(`📸 Capturing ${childrenArray.length} children from artboard ${artboard.id}`);
                
                for (const child of childrenArray) {
                    try {
                        const childData = this.captureNodeData(child);
                        if (childData) {
                            artboardChildren.push(childData);
                        }
                    } catch (error) {
                        console.warn(`Failed to capture child node:`, error);
                    }
                }
                
                const artboardData = {
                    id: artboard.id,
                    children: artboardChildren
                };
                pageData.artboards.push(artboardData);
                console.log(`✓ Captured artboard with ${artboardChildren.length} children`);
            }

            snapshot.pages.push(pageData);
        }

        console.log('📦 Document structure captured:', JSON.stringify(snapshot, null, 2));
        return snapshot;
    }

    /**
     * Capture a single node's data
     */
    captureNodeData(node) {
        const nodeData = {
            id: node.id,
            type: node.type,
            // Capture basic properties
            translation: node.translation ? { x: node.translation.x, y: node.translation.y } : undefined,
            rotation: node.rotation,
            opacity: node.opacity,
            locked: node.locked,
            // Capture node-specific properties
            ...this.captureNodeSpecificProperties(node)
        };

        // Recursively capture children (use children for groups, not allChildren)
        if (node.children && node.children.length > 0) {
            nodeData.children = [];
            for (const child of node.children) {
                nodeData.children.push(this.captureNodeData(child));
            }
        }

        return nodeData;
    }

    /**
     * Capture properties specific to different node types
     */
    captureNodeSpecificProperties(node) {
        const props = {};

        // Rectangle properties
        if (node.type === 'Rectangle') {
            props.width = node.width;
            props.height = node.height;
            if (node.fill) {
                props.fill = this.captureFill(node.fill);
            }
            if (node.stroke) {
                props.stroke = this.captureStroke(node.stroke);
            }
        }

        // Ellipse properties
        if (node.type === 'Ellipse') {
            props.rx = node.rx;
            props.ry = node.ry;
            if (node.fill) {
                props.fill = this.captureFill(node.fill);
            }
            if (node.stroke) {
                props.stroke = this.captureStroke(node.stroke);
            }
        }

        // Text properties
        if (node.type === 'Text') {
            if (node.fullContent) {
                props.text = node.fullContent.text;
                props.textAlignment = node.textAlignment;
            }
        }

        // Group properties
        if (node.type === 'Group') {
            if (node.maskShape) {
                props.hasMask = true;
            }
        }

        // Line properties
        if (node.type === 'Line') {
            props.startX = node.startX;
            props.startY = node.startY;
            props.endX = node.endX;
            props.endY = node.endY;
            if (node.stroke) {
                props.stroke = this.captureStroke(node.stroke);
            }
        }

        // Path properties
        if (node.type === 'Path') {
            props.path = node.path;
            if (node.fill) {
                props.fill = this.captureFill(node.fill);
            }
            if (node.stroke) {
                props.stroke = this.captureStroke(node.stroke);
            }
        }

        return props;
    }

    /**
     * Capture fill properties
     */
    captureFill(fill) {
        if (fill.type === 'Color') {
            return {
                type: 'Color',
                color: {
                    red: fill.color.red,
                    green: fill.color.green,
                    blue: fill.color.blue,
                    alpha: fill.color.alpha
                }
            };
        }
        return { type: fill.type };
    }

    /**
     * Capture stroke properties
     */
    captureStroke(stroke) {
        if (stroke.type === 'Color') {
            return {
                type: 'Color',
                color: {
                    red: stroke.color.red,
                    green: stroke.color.green,
                    blue: stroke.color.blue,
                    alpha: stroke.color.alpha
                },
                width: stroke.width,
                position: stroke.position
            };
        }
        return { type: stroke.type };
    }

    /**
     * Restore document from snapshot
     * Uses queueAsyncEdit to ensure proper edit timing
     */
    async restoreFromSnapshot(snapshot) {
        try {
            if (!snapshot || !snapshot.pages || snapshot.pages.length === 0) {
                throw new Error('Invalid snapshot: no pages found');
            }

            console.log('🔄 Starting document restoration from snapshot...');
            console.log('📋 Snapshot has', snapshot.pages.length, 'page(s)');

            // Use queueAsyncEdit to ensure edits happen at the right time
            await this.editor.queueAsyncEdit(() => {
                const root = this.editor.documentRoot;
                const existingPages = Array.from(root.pages);

                // Get or create first page
                let firstPage = existingPages[0];
                if (!firstPage) {
                    const firstPageData = snapshot.pages[0];
                    firstPage = root.pages.addPage({
                        width: firstPageData.width,
                        height: firstPageData.height
                    });
                    console.log('📄 Created new first page');
                } else {
                    console.log('📄 Reusing existing first page');
                }

                // Remove extra pages
                if (existingPages.length > 1) {
                    console.log(`🗑️ Removing ${existingPages.length - 1} extra page(s)`);
                    for (let i = 1; i < existingPages.length; i++) {
                        existingPages[i].removeFromParent();
                    }
                }

                // Restore pages
                for (let pageIndex = 0; pageIndex < snapshot.pages.length; pageIndex++) {
                    const pageData = snapshot.pages[pageIndex];
                    let page;

                    if (pageIndex === 0) {
                        // Use first page
                        page = firstPage;
                        // Update dimensions
                        if (page.width !== pageData.width || page.height !== pageData.height) {
                            page.width = pageData.width;
                            page.height = pageData.height;
                        }
                        if (pageData.name !== undefined) {
                            page.name = pageData.name;
                        }
                    } else {
                        // Create new page
                        page = root.pages.addPage({
                            width: pageData.width,
                            height: pageData.height
                        });
                        if (pageData.name !== undefined) {
                            page.name = pageData.name;
                        }
                        console.log(`📄 Created page ${pageIndex + 1}`);
                    }

                    // Handle artboards
                    const existingArtboards = Array.from(page.artboards);
                    let firstArtboard = existingArtboards[0];

                    // Remove extra artboards
                    if (existingArtboards.length > 1) {
                        console.log(`🗑️ Removing ${existingArtboards.length - 1} extra artboard(s)`);
                        for (let i = 1; i < existingArtboards.length; i++) {
                            existingArtboards[i].removeFromParent();
                        }
                    }

                    // Restore artboards
                    for (let artboardIndex = 0; artboardIndex < pageData.artboards.length; artboardIndex++) {
                        const artboardData = pageData.artboards[artboardIndex];
                        let artboard;

                        if (artboardIndex === 0 && firstArtboard) {
                            artboard = firstArtboard;
                            console.log('🎨 Reusing existing first artboard');
                        } else {
                            artboard = page.artboards.addArtboard();
                            console.log(`🎨 Created artboard ${artboardIndex + 1}`);
                        }

                        // Clear existing children
                        const existingChildren = Array.from(artboard.children);
                        console.log(`🗑️ Clearing ${existingChildren.length} existing children from artboard`);
                        for (const child of existingChildren) {
                            child.removeFromParent();
                        }

                        // Restore children
                        if (artboardData.children && artboardData.children.length > 0) {
                            console.log(`🔄 Restoring ${artboardData.children.length} nodes to artboard ${artboard.id}`);
                            console.log(`📋 First few nodes:`, artboardData.children.slice(0, 3).map(n => ({ type: n.type, id: n.id })));
                            this.restoreNodes(artboard, artboardData.children);
                            
                            // Verify nodes were added
                            const childrenAfter = Array.from(artboard.children);
                            console.log(`✅ Artboard now has ${childrenAfter.length} children`);
                        } else {
                            console.warn(`⚠️ No children found in artboard data for artboard ${artboard.id}`);
                        }
                    }
                }
            });

            console.log('✅ Document restored from snapshot successfully');
            return { success: true };
        } catch (error) {
            console.error('❌ Error restoring from snapshot:', error);
            console.error('Error stack:', error.stack);
            throw error;
        }
    }

    /**
     * Restore nodes recursively
     * This must be called within a queueAsyncEdit context
     */
    restoreNodes(parent, nodesData) {
        if (!nodesData || nodesData.length === 0) {
            console.warn('⚠️ restoreNodes called with empty nodesData');
            return;
        }

        if (!parent || !parent.children) {
            console.error('❌ restoreNodes called with invalid parent:', parent);
            return;
        }

        let restoredCount = 0;
        let failedCount = 0;

        for (const nodeData of nodesData) {
            try {
                if (!nodeData || !nodeData.type) {
                    console.warn('⚠️ Invalid node data:', nodeData);
                    failedCount++;
                    continue;
                }

                const node = this.createNodeFromData(nodeData);
                if (node) {
                    // Append to parent's children
                    try {
                        parent.children.append(node);
                        restoredCount++;
                        console.log(`  ✓ Restored ${nodeData.type} (id: ${nodeData.id?.substring(0, 8)}...)`);
                        
                        // Verify it was added
                        const childrenCount = parent.children.length;
                        console.log(`    Parent now has ${childrenCount} children`);
                        
                        // Restore children if this is a container
                        if (nodeData.children && nodeData.children.length > 0) {
                            if (node.children) {
                                // This is a group or container node
                                console.log(`    Restoring ${nodeData.children.length} children into ${nodeData.type}`);
                                this.restoreNodes(node, nodeData.children);
                            } else {
                                console.warn(`  ⚠️ Node ${nodeData.type} has children data but doesn't support children`);
                            }
                        }
                    } catch (appendError) {
                        console.error(`  ✗ Failed to append ${nodeData.type} to parent:`, appendError);
                        failedCount++;
                    }
                } else {
                    console.warn(`  ✗ Failed to create node of type: ${nodeData.type}`);
                    failedCount++;
                }
            } catch (error) {
                console.error(`  ✗ Failed to restore node ${nodeData?.type} (${nodeData?.id}):`, error);
                failedCount++;
                // Continue with other nodes
            }
        }

        console.log(`  📊 Restore summary: ${restoredCount} restored, ${failedCount} failed out of ${nodesData.length} total`);
    }

    /**
     * Create a node from snapshot data
     */
    createNodeFromData(nodeData) {
        if (!nodeData || !nodeData.type) {
            console.warn('⚠️ Invalid node data:', nodeData);
            return null;
        }

        const { type, translation, rotation, opacity, locked } = nodeData;
        let node = null;

        try {
            // Create node based on type
            switch (type) {
                case 'Rectangle':
                    node = this.editor.createRectangle();
                    if (nodeData.width !== undefined) node.width = nodeData.width;
                    if (nodeData.height !== undefined) node.height = nodeData.height;
                    break;

                case 'Ellipse':
                    node = this.editor.createEllipse();
                    if (nodeData.rx !== undefined) node.rx = nodeData.rx;
                    if (nodeData.ry !== undefined) node.ry = nodeData.ry;
                    break;

                case 'Line':
                    node = this.editor.createLine();
                    if (nodeData.startX !== undefined && nodeData.startY !== undefined &&
                        nodeData.endX !== undefined && nodeData.endY !== undefined) {
                        node.setEndPoints(nodeData.startX, nodeData.startY, nodeData.endX, nodeData.endY);
                    }
                    break;

                case 'Text':
                    node = this.editor.createText(nodeData.text || '');
                    if (nodeData.textAlignment !== undefined) {
                        node.textAlignment = nodeData.textAlignment;
                    }
                    break;

                case 'Group':
                    node = this.editor.createGroup();
                    break;

                case 'Path':
                    if (nodeData.path) {
                        node = this.editor.createPath(nodeData.path);
                    }
                    break;

                default:
                    console.warn(`⚠️ Unsupported node type for restoration: ${type}`);
                    return null;
            }

            if (!node) {
                console.warn(`⚠️ Failed to create node of type: ${type}`);
                return null;
            }

            // Restore basic properties
            if (translation && translation.x !== undefined && translation.y !== undefined) {
                node.translation = { x: translation.x, y: translation.y };
            }
            if (rotation !== undefined && !isNaN(rotation)) {
                node.rotation = rotation;
            }
            if (opacity !== undefined && !isNaN(opacity)) {
                node.opacity = opacity;
            }
            if (locked !== undefined) {
                node.locked = locked;
            }

            // Restore fill
            if (nodeData.fill && node.fill !== undefined) {
                try {
                    if (nodeData.fill.type === 'Color' && nodeData.fill.color) {
                        const fill = this.editor.makeColorFill(nodeData.fill.color);
                        node.fill = fill;
                    }
                } catch (error) {
                    console.warn('⚠️ Failed to restore fill:', error);
                }
            }

            // Restore stroke
            if (nodeData.stroke && node.stroke !== undefined) {
                try {
                    if (nodeData.stroke.type === 'Color' && nodeData.stroke.color) {
                        const stroke = this.editor.makeStroke({
                            color: nodeData.stroke.color,
                            width: nodeData.stroke.width || 1,
                            position: nodeData.stroke.position
                        });
                        node.stroke = stroke;
                    }
                } catch (error) {
                    console.warn('⚠️ Failed to restore stroke:', error);
                }
            }

            return node;
        } catch (error) {
            console.error(`❌ Error creating node of type ${type}:`, error);
            return null;
        }
    }
}

export default SnapshotService;
