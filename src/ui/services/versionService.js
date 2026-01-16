/**
 * Version service for managing semantic versioning
 */

class VersionService {
    /**
     * Generate next semantic version based on existing commits
     */
    generateNextVersion(commits) {
        if (!commits || commits.length === 0) {
            return 'v1.0';
        }

        // Get the latest version
        const latestCommit = commits[0];
        const latestVersion = latestCommit.versionId;

        // Parse version (e.g., "v1.2" -> major: 1, minor: 2)
        const match = latestVersion.match(/^v(\d+)\.(\d+)$/);
        if (!match) {
            // If format is unexpected, start fresh
            return 'v1.0';
        }

        const major = parseInt(match[1], 10);
        const minor = parseInt(match[2], 10);

        // Increment minor version for new commits
        // Major version can be incremented manually by user if needed
        return `v${major}.${minor + 1}`;
    }

    /**
     * Format version for display
     */
    formatVersion(versionId) {
        return versionId;
    }
}

export default VersionService;
