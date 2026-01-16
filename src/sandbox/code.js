import addOnSandboxSdk from "add-on-sdk-document-sandbox";
import { editor } from "express-document-sdk";
import SnapshotService from "./services/snapshotService.js";

// Get the document sandbox runtime.
const { runtime } = addOnSandboxSdk.instance;

// We'll need to get addOnUISdk reference from the UI runtime
// For now, we'll create a placeholder that will be set up properly
let addOnUISdkRef = null;

function start() {
    // APIs to be exposed to the UI runtime
    const sandboxApi = {
        /**
         * Capture a snapshot of the current design structure
         * (Thumbnail generation happens in UI context)
         */
        captureSnapshot: async () => {
            const snapshotService = new SnapshotService(editor);
            return await snapshotService.captureSnapshot();
        },

        /**
         * Restore document from a snapshot
         */
        restoreFromSnapshot: async (snapshot) => {
            const snapshotService = new SnapshotService(editor);
            return await snapshotService.restoreFromSnapshot(snapshot);
        }
    };

    // Expose `sandboxApi` to the UI runtime.
    runtime.exposeApi(sandboxApi);
}

start();
