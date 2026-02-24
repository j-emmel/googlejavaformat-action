import * as github from '@actions/github';
import { CommandExecutor } from './exec';
import { repositoryName as GJF_REPO_NAME, repositoryOwner as GJF_REPO_OWNER } from './const';
import { RestEndpointMethodTypes } from '@octokit/plugin-rest-endpoint-methods';

type ReleaseDataArray = RestEndpointMethodTypes['repos']['listReleases']['response']['data'];
export type ReleaseData = ReleaseDataArray[0];
export type Octokit = ReturnType<typeof github.getOctokit>;

export class Releases {
    private readonly octokit: Octokit;

    constructor(octokit: Octokit) {
        this.octokit = octokit;
    }

    async getAllReleaseData(): Promise<ReleaseData[]> {
        const params = { owner: GJF_REPO_OWNER, repo: GJF_REPO_NAME, per_page: 100 };
        const allReleases = await this.octokit.paginate(this.octokit.rest.repos.listReleases, params);
        return allReleases;
    }

    async getLatestReleaseData(javaVersion: number): Promise<ReleaseData> {
        if (javaVersion < 11) {
            // Versions after 1.7 require JDK 11+
            return (await this.getReleaseDataByName('1.7'))!;
        }
        if (javaVersion < 17) {
            // Versions after v1.24.0 require JDK 17+
            return (await this.getReleaseDataByName('v1.24.0'))!;
        }
        if (javaVersion < 21) {
            // Versions after v1.28.0 require JDK 21+
            return (await this.getReleaseDataByName('v1.28.0'))!;
        }

        const params = { owner: GJF_REPO_OWNER, repo: GJF_REPO_NAME };
        const response = await this.octokit.rest.repos.getLatestRelease(params);
        return response.data;
    }

    async getReleaseDataByName(releaseName: string): Promise<ReleaseData | undefined> {
        const allReleaseData = await this.getAllReleaseData();
        return allReleaseData.find(r => r.name === releaseName);
    }
}
