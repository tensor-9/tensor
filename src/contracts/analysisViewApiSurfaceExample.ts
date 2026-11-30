/** Generated from the two-request apiSurfaceHar fixture through the HAR decoder and view service. */
export const API_SURFACE_EXAMPLE = {
  input: {
    source: {
      kind: "retained-evidence",
      evidence_id:
        "ev_cbc11e7ea0a7811bd53ce33dd40bf32c5020ee863f8396bfa8e8802d625127d8",
    },
    view: {
      kind: "api-surface",
      offset: 0,
      limit: 50,
    },
  },
  output: {
    parent_evidence_id:
      "ev_cbc11e7ea0a7811bd53ce33dd40bf32c5020ee863f8396bfa8e8802d625127d8",
    parent_operation: "inspect_web_network_capture",
    parent_digest:
      "cbc11e7ea0a7811bd53ce33dd40bf32c5020ee863f8396bfa8e8802d625127d8",
    view_digest:
      "aaeb77af668d95684bf0352c6df4809c53a577a5cdfdbca78b7db2ada83102f5",
    artifact: {
      path: "/fixtures/api-surface.har",
      sha256:
        "c2d06ce6be33381543cfcbf4b440f3e62ad0d0611563483eb074d05d6aead6c8",
    },
    coverage: {
      status: "page",
      examined: 1,
      total: 1,
      next_offset: null,
      exhausted: true,
    },
    limitations: [
      "Grouping does not establish handler identity, URL-space schemas or causality.",
      "HAR text without an encoding declaration is producer-decoded Unicode. Unsupported declared body encodings remain opaque; original body bytes remain unknown unless content explicitly uses valid base64. Declared sizes are preserved independently of retained bytes. mitmproxy 12.2.3 SaveHar may report null optional postData.text; that null is retained and omitted only from the upstream validation copy.",
    ],
    unknowns: [],
    records: {
      examined: 2,
      total: 2,
      excluded: 0,
    },
    templated_groups: 1,
    groups: [
      {
        method: "GET",
        origin: "https://api.example.test",
        path_template: "/users/{numeric}",
        templated_segments: [
          {
            segment_index: 1,
            rule: "numeric",
            basis: "inferred",
            observed_values: ["8812", "9031"],
          },
        ],
        record_ordinals: [0, 1],
        statuses: [200, 404],
        content_types: ["application/json", "text/plain"],
        flags: ["mixed-statuses", "mixed-content-types"],
      },
    ],
    excluded_records: [],
    kind: "api-surface",
    view: {
      kind: "api-surface",
      offset: 0,
      limit: 50,
    },
  },
} as const;
