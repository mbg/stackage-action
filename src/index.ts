import * as core from "@actions/core";

/** A resolver name is `lts-` plus the major version number. */
type ResolverName = `lts-${number}`;
/** A resolver version is a resolver name plus the minor version number. */
type ResolverVersion = `${ResolverName}.${number}`;
/** A nightly version is `nightly-` plus its release date. */
type NightlyVersion = `nightly-${number}-${number}-${number}`;

type LatestVersions = {
  /** The latest LTS resolver. */
  lts?: ResolverVersion;
  /** The latest nightly LTS resolver. */
  nightly?: NightlyVersion;
};

/**
 * A mapping of resolver names to their latest versions.
 * E.g. `"lts-24": "lts-24.60"`
 */
type ResolverVersions = { [resolver: ResolverName]: ResolverVersion };

/** The response format we expect from the API. */
type ResolverResponse = Required<LatestVersions> & ResolverVersions;

async function getLatestResolvers(): Promise<ResolverResponse> {
  const response = await fetch(
    "https://stackage-haddock.haskell.org/snapshots.json",
  );

  if (response.status === 200) {
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) {
      throw new Error(
        `Expected the response to be an object, but got ${typeof data}`,
      );
    }

    return data as ResolverResponse;
  } else {
    throw new Error(
      `Couldn't fetch snapshots (status ${response.status}): ${response.text()}`,
    );
  }
}

async function main() {
  const resolvers = await getLatestResolvers();

  const latestMinorVersions: LatestVersions & ResolverVersions = {
    ...resolvers,
  };
  delete latestMinorVersions.lts;
  delete latestMinorVersions.nightly;

  core.setOutput("lts", resolvers.lts);
  core.setOutput("nightly", resolvers.nightly);
  core.setOutput("versions", JSON.stringify(latestMinorVersions));
}

void main();
