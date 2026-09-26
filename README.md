# Stackage Action

A small utility Action which queries `https://stackage-haddock.haskell.org/snapshots.json` for the latest resolver versions and makes them available as outputs.

## Basic usage

```yaml
- name: "Get resolver versions"
  id: resolvers
  uses: mbg/stackage-action@v1

- name: "Print outputs"
  env:
    LATEST_LTS: ${{ steps.run.outputs.lts }}
    NIGHTLY_LTS: ${{ steps.run.outputs.nightly }}
    MINOR_VERSIONS: ${{ steps.run.outputs.versions }}
  run: |
    echo "Latest: $LATEST_LTS"
    echo "Nightly: $NIGHTLY_LTS"
    echo "-----"
    echo "$MINOR_VERSIONS" | jq
```

The available outputs are:

| Output | Description |
|--------|-------------|
| `lts`  | The latest LTS resolver |
| `nightly` | The latest nightly resolver |
| `versions` | A stringified JSON object mapping major LTS versions to their latest minor versions |

## Filtering resolvers

The optional `noOlderThan` input can be used to filter out results from `versions` that are older than the specified value.

```yaml
- name: "Get resolver versions"
  id: resolvers
  uses: mbg/stackage-action@v1
  with:
    # Accepts e.g. `lts-9`, `lts-9.1`, `9`, `9.1`.
    noOlderThan: lts-9
```
