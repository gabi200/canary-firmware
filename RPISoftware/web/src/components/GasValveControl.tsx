/**
 * Remote gas valve of an air node: its state, and for managers / admins / technicians a
 * "Close gas" button (asks first) while it is open. "Reopen gas" shows only in Demo mode: on a
 * real building gas is reopened on site, after a check, never from the console.
 */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useHubMode } from "../api/hooks";
import type { NodeOut } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { useT } from "../i18n";
import { COMMAND_SPACING_MS, isPending, sendNodeCommand, useLiveCommand } from "../lib/commands";
import { pick } from "../lib/nodes";
import { useNow } from "../lib/useNow";
import { ConfirmDialog } from "./ConfirmDialog";
import { ValveIcon } from "./Icons";
import { CommandChip, canCommand } from "./NodeCommands";

/** a settled chip stays up this long, as in NodeCommands */
const CHIP_MS = 60_000;

export function GasValveControl({ node, room }: { node: NodeOut; room: string }) {
  const { session, token } = useAuth();
  const hubMode = useHubMode();
  const { t } = useT();
  const qc = useQueryClient();
  const live = useLiveCommand(node.id);
  const [confirmClose, setConfirmClose] = useState(false);
  const pending = isPending(live);
  const gasLive = !!live && (live.command === "CLOSE" || live.command === "OPEN") ? live : undefined;
  const recent = !!live && (pending || Date.now() - (live.settledAt ?? live.startedAt) < CHIP_MS);
  const now = useNow(1000, recent);
  const state = pick(node.status, "gas_valve.state");
  if (node.kind !== "air" || (state !== "open" && state !== "closed")) return null;

  const closed = state === "closed";
  const allowed = canCommand(session?.role);
  const canReopen = closed && hubMode?.mode === "demo";
  const reason = !node.online
    ? t("nodecmd.offlineReason")
    : pending
      ? t("nodecmd.busyReason")
      : live && now - live.startedAt < COMMAND_SPACING_MS
        ? t("nodecmd.spacingReason")
        : undefined;
  const chipVisible = !!gasLive && (pending || now - (gasLive.settledAt ?? gasLive.startedAt) < CHIP_MS);
  const send = (command: "CLOSE" | "OPEN") => {
    void sendNodeCommand({ token, nodeId: node.id, command, qc });
  };

  return (
    <div className="ncmd compact">
      <div className="ncmd-row" role="group" aria-label={t("gas.label")}>
        <span className="small">{t("gas.label")}</span>
        <span className={`pill ${closed ? "attention" : "ok"}`}>{t(closed ? "gas.closed" : "gas.openState")}</span>
        {allowed && !closed && (
          <button type="button" className="btn small-btn" disabled={!!reason} title={reason} onClick={() => setConfirmClose(true)}>
            <ValveIcon /> {t("gas.close")}
          </button>
        )}
        {allowed && canReopen && (
          <button type="button" className="btn small-btn" disabled={!!reason} title={reason} onClick={() => send("OPEN")}>
            <ValveIcon /> {t("gas.reopen")}
          </button>
        )}
        {chipVisible && gasLive && <CommandChip c={gasLive} />}
      </div>
      {confirmClose && (
        <ConfirmDialog
          title={t("gas.confirmClose", { room })}
          confirmLabel={t("gas.close")}
          danger
          onCancel={() => setConfirmClose(false)}
          onConfirm={() => {
            setConfirmClose(false);
            send("CLOSE");
          }}
        />
      )}
    </div>
  );
}
