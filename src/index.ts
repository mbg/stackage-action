import * as core from "@actions/core";

type ResolverName = `lts-${number}`;

interface ResolverResponse {
  lts: string;
  nightly: string;
  [resolver: ResolverName]: string;
}

async function getLatestResolvers(): Promise<ResolverResponse> {
  const response = await fetch(
    "https://stackage-haddock.haskell.org/snapshots.json",
  );
  return response.json();
}

async function main() {
  const resolvers = await getLatestResolvers();
  console.log(resolvers);

  core.setOutput("lts", resolvers.lts);
  core.setOutput("nightly", resolvers.nightly);
}

void main();
