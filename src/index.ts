import * as core from "@actions/core";
import * as semver from "semver";

/** The prefix that LTS resolvers have. */
const ltsPrefix = "lts-";

/** The prefix that nightly resolvers have. */
const nightlyPrefix = "nightly-";

/** A type representing the LTS resolver prefix. */
type LTSPrefix = typeof ltsPrefix;

/** A type representing the nightly resolver prefix. */
type NightlyPrefix = typeof nightlyPrefix;

/** A resolver name is `lts-` plus the major version number. */
type ResolverName = `${LTSPrefix}${number}`;
/** A resolver version is a resolver name plus the minor version number. */
type ResolverVersion = `${ResolverName}.${number}`;
/** A nightly version is `nightly-` plus its release date. */
type NightlyVersion = `${NightlyPrefix}${number}-${number}-${number}`;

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

function extractVersionMappings(resolvers: ResolverResponse): ResolverVersions {
  const latestMinorVersions: LatestVersions & ResolverVersions = {
    ...resolvers,
  };
  delete latestMinorVersions.lts;
  delete latestMinorVersions.nightly;

  return latestMinorVersions;
}

/** Strips `ltsPrefix` from `value` if present. */
function stripLtsPrefix(value: string) {
  // Strip the `lts-` prefix if it was provided.
  if (value.startsWith(ltsPrefix)) {
    return value.substring(ltsPrefix.length);
  }

  // Otherwise return the original value.
  return value;
}

/** Attempts to parse `value` as a SemVer. */
function parseLtsVersion(value: string) {
  return semver.coerce(stripLtsPrefix(value), { loose: true });
}

async function main() {
  const resolvers = await getLatestResolvers();
  const latestMinorVersions = extractVersionMappings(resolvers);
  const noOlderThanInput = stripLtsPrefix(core.getInput("noOlderThan"));

  if (noOlderThanInput !== "") {
    const noOlderThanVer = semver.coerce(noOlderThanInput, { loose: true });

    if (noOlderThanVer === null) {
      throw new Error(
        `The input provided for 'noOlderThan' is not a valid semver: ${noOlderThanInput}`,
      );
    }

    core.info(`Removing versions older than ${noOlderThanVer} from output...`);

    for (const [resolverName, resolverVersionStr] of Object.entries(
      latestMinorVersions,
    )) {
      const resolverVersion = parseLtsVersion(resolverVersionStr);

      if (resolverVersion === null) {
        core.warning(
          `Version value for '${resolverName}' is not valid: ${resolverVersionStr}`,
        );
        continue;
      }

      if (semver.lt(resolverVersion, noOlderThanVer)) {
        core.info(
          `Not returning '${resolverName}' since ${resolverVersion}<${noOlderThanVer}`,
        );
        delete latestMinorVersions[resolverName as ResolverName];
      } else {
        core.debug(
          `Keeping '${resolverName}' since ${resolverVersion}>=${noOlderThanVer}`,
        );
      }
    }
  }

  core.setOutput("lts", resolvers.lts);
  core.setOutput("nightly", resolvers.nightly);
  core.setOutput("versions", JSON.stringify(latestMinorVersions));
}

void main();
