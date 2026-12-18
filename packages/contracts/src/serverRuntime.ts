import * as Schema from "effect/Schema";

/**
 * Shape of the `server-runtime.json` file a live server persists next to its
 * database (see apps/server/src/serverRuntimeState.ts for the write side).
 * Read by `t3 pair` discovery and by the desktop app when deciding whether to
 * adopt an already-running server instead of spawning its own.
 */
export const RuntimeConnectTunnel = Schema.Struct({
  pid: Schema.Int,
  hostname: Schema.String.check(Schema.isPattern(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i)),
  unreachable: Schema.Boolean,
});

export const PersistedServerRuntimeState = Schema.Struct({
  // Schema version of this file, not the server build. See `serverVersion`.
  version: Schema.Literal(1),
  pid: Schema.Int,
  ownerId: Schema.optional(Schema.String),
  host: Schema.optional(Schema.String),
  privateNetworkOnly: Schema.optional(Schema.Boolean),
  port: Schema.Int,
  origin: Schema.String,
  connectTunnel: Schema.optional(RuntimeConnectTunnel),
  // Present when the server fronts a dev web server (VITE_DEV_SERVER_URL).
  // Dev is single-origin: browsers must pair through this URL, not `origin`.
  devUrl: Schema.optional(Schema.String),
  startedAt: Schema.String,
  /**
   * Set when the boot-service launcher supervises this server. Lets a CLI
   * tell a service-managed server apart from one started by hand, which is
   * the difference between "restart the service" and "stop your terminal".
   */
  serviceManaged: Schema.optional(Schema.Boolean),
  /**
   * The server build that wrote this record. `t3 triage` reports it because
   * the CLI that runs triage can be a different build. Missing on records
   * written by older servers.
   */
  serverVersion: Schema.optional(Schema.String),
  // The managed policy this server loaded at startup, null for none; absent from older servers.
  managedPolicy: Schema.optional(
    Schema.NullOr(
      Schema.Struct({
        source: Schema.String,
        organization: Schema.String,
        fingerprint: Schema.String,
      }),
    ),
  ),
});
export type PersistedServerRuntimeState = typeof PersistedServerRuntimeState.Type;

/**
 * Machine-readable result of `t3 pair --json`, printed as one JSON line on
 * stdout. The desktop app runs the bundled server CLI with this flag to mint
 * a bootstrap credential against an adopted (externally started) server.
 */
export const PairingMintResult = Schema.Struct({
  origin: Schema.String,
  pairingUrl: Schema.String,
  token: Schema.String,
  expiresAt: Schema.String,
  serverLabel: Schema.String,
});
export type PairingMintResult = typeof PairingMintResult.Type;
