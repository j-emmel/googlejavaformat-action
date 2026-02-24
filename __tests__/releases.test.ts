import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { Octokit, ReleaseData, Releases } from "../src/releases";
import { RequestError } from "@octokit/request-error";

const dummyReleaseData: ReleaseData = {
    url: "",
    html_url: "",
    assets_url: "",
    upload_url: "",
    tarball_url: null,
    zipball_url: null,
    id: 0,
    node_id: "",
    tag_name: "",
    target_commitish: "",
    name: "dummy-release-data",
    draft: false,
    prerelease: false,
    created_at: "",
    published_at: null,
    author: {
        name: undefined,
        email: undefined,
        login: "",
        id: 0,
        node_id: "",
        avatar_url: "",
        gravatar_id: null,
        url: "",
        html_url: "",
        followers_url: "",
        following_url: "",
        gists_url: "",
        starred_url: "",
        subscriptions_url: "",
        organizations_url: "",
        repos_url: "",
        events_url: "",
        received_events_url: "",
        type: "",
        site_admin: false,
        starred_at: undefined
    },
    assets: []
};

const dummyReleaseData_1_7 = { ...dummyReleaseData, name: '1.7' };
const dummyReleaseData_v1_24_0 = { ...dummyReleaseData, name: 'v1.24.0' };
const dummyReleaseData_v1_28_0 = { ...dummyReleaseData, name: 'v1.28.0' };
const allReleases = [dummyReleaseData, dummyReleaseData_1_7, dummyReleaseData_v1_24_0, dummyReleaseData_v1_28_0];

type Paginate = Octokit['paginate'];
type ListReleases = Octokit['rest']['repos']['listReleases'];
type GetLatestRelease = Octokit['rest']['repos']['getLatestRelease'];
const mockPaginate = jest.fn<Paginate>();
const mockListReleases = jest.fn<ListReleases>();
const mockGetLatestRelease = jest.fn<GetLatestRelease>();
const octokit = {
    paginate: mockPaginate,
    rest: {
        repos: {
            listReleases: mockListReleases,
            getLatestRelease: mockGetLatestRelease,
        }
    }
} as unknown as Octokit;

beforeEach(() => {
    jest.clearAllMocks();
})

function mockOctokitReturnReleases() {
    mockPaginate.mockReturnValueOnce(Promise.resolve(allReleases));
}

function mockOctokitReturnRelease(releaseData: ReleaseData) {
    mockGetLatestRelease.mockReturnValueOnce(Promise.resolve({
        headers: undefined as any,
        status: 200,
        url: '',
        data: releaseData
    }));
}

describe('get all release data', () => {
    test('get all release data with octokit', async () => {
        mockOctokitReturnReleases();
        const releases = new Releases(octokit);
        const results = await releases.getAllReleaseData();
        expect(results).toEqual(allReleases);
        expect(mockPaginate).toHaveBeenCalledWith(octokit.rest.repos.listReleases, expect.anything());
        expect(mockGetLatestRelease).not.toBeCalled();
    });

    test('get all release data with octokit and call fails', async () => {
        const error = new RequestError("Not Found", 500, {
            request: {
                method: "GET",
                url: "/repos/google/google-java-format/releases",
                headers: {},
            },
            response: {
                status: 500,
                url: "/repos/google/google-java-format/releases",
                headers: {},
                data: { message: "Error" },
            },
        });
        mockPaginate.mockRejectedValue(error);
        const releases = new Releases(octokit);
        await expect(releases.getAllReleaseData()).rejects.toThrow(error);
        expect(mockPaginate).toHaveBeenCalledWith(octokit.rest.repos.listReleases, expect.anything());
    });
});

describe('get latest release data', () => {
    const casesJavaVersions: [number, ReleaseData][] = [[8, dummyReleaseData_1_7], [11, dummyReleaseData_v1_24_0], [17, dummyReleaseData_v1_28_0]];

    describe('get latest release data with octokit', () => {
        const releases = new Releases(octokit);

        test.each(casesJavaVersions)('when java version is %i, then return release %o', async (javaVersion, expectedRelease) => {
            mockOctokitReturnReleases();
            const result = await releases.getLatestReleaseData(javaVersion);
            expect(result).toEqual(expectedRelease);
        });

        test('when java version is 21, then return latest release', async () => {
            mockOctokitReturnRelease(dummyReleaseData);
            const result = await releases.getLatestReleaseData(21);
            expect(result).toEqual(dummyReleaseData);
        });
    });
});

describe('get release by name', () => {
    test('get release by name (existing)', async () => {
        mockOctokitReturnReleases();
        const releases = new Releases(octokit);
        const result = await releases.getReleaseDataByName('dummy-release-data');
        expect(result).toEqual(dummyReleaseData);
    });

    test('get release by name (non-existing)', async () => {
        mockOctokitReturnReleases();
        const releases = new Releases(octokit);
        const result = await releases.getReleaseDataByName('non-existing-data');
        expect(result).toBeUndefined();
    });
});
