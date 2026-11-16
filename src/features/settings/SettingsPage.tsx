import { MobileExportAction } from "../../ui/MobileExportAction";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Panel } from "../../ui/Panel";
import { Modal } from "../../ui/Modal";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/TextField";
import { Checkbox } from "../../ui/Checkbox";
import {
  settingsRepository,
  type SettingsRepository,
} from "../../services/apiSettings";
import { downloadBlob } from "../../utils/exports";
import { privateCacheEpoch } from "../../services/queryClient";
import { loaderKey } from "../../hooks/useDemoQuery";
import { parseBackup, type ChurchBackup, type RestorePreview } from "./backup";
import type { ChurchProfile } from "../reports/analyticsTypes";
import { BackupValidationError, BACKUP_MAX_BYTES } from "./backupValidation";
function ProfileForm({
  profile,
  onSave,
  busy,
}: {
  profile: ChurchProfile;
  onSave: (p: ChurchProfile) => Promise<void>;
  busy: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChurchProfile>({ defaultValues: profile });
  return (
    <form onSubmit={handleSubmit(onSave)} noValidate>
      <fieldset disabled={busy || isSubmitting} className="settings-form">
        <TextField
          label="Church Name"
          {...register("church_name", {
            required: "Enter the church name.",
            validate: (v) => !!v.trim() || "Enter the church name.",
            maxLength: { value: 150, message: "Use up to 150 characters." },
          })}
          error={errors.church_name?.message}
        />
        <TextField
          label="Resident Pastor"
          {...register("pastor", {
            required: "Enter the pastor’s name.",
            validate: (v) => !!v.trim() || "Enter the pastor’s name.",
            maxLength: { value: 150, message: "Use up to 150 characters." },
          })}
          error={errors.pastor?.message}
        />
        <TextField
          label="Address"
          {...register("address", {
            required: "Enter the church address.",
            validate: (v) => !!v.trim() || "Enter the church address.",
            maxLength: { value: 500, message: "Use up to 500 characters." },
          })}
          error={errors.address?.message}
        />
        <Button type="submit" loading={busy || isSubmitting}>
          Save profile
        </Button>
      </fieldset>
    </form>
  );
}
export function SettingsPage({
  repository = settingsRepository,
}: {
  repository?: SettingsRepository;
}) {
  const client = useQueryClient(),
    query = useQuery({
      queryKey: ["church-settings", loaderKey(repository)],
      queryFn: () => repository.load(),
    });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [backup, setBackup] = useState<ChurchBackup>(),
    [preview, setPreview] = useState<RestorePreview>(),
    [mode, setMode] = useState<"restore" | "erase">(),
    [phrase, setPhrase] = useState(""),
    [restoreProfile, setRestoreProfile] = useState(false);
  const lock = useRef(false),
    file = useRef<HTMLInputElement>(null);
  const close = () => {
    setMode(undefined);
    setBackup(undefined);
    setPreview(undefined);
    setPhrase("");
    setRestoreProfile(false);
  };
  const run = async (task: () => Promise<void>, message: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const epoch = privateCacheEpoch(client);
    try {
      await task();
      if (epoch !== privateCacheEpoch(client)) return;
      void client.invalidateQueries();
      toast.success(message);
      close();
    } catch (failure) {
      if (epoch === privateCacheEpoch(client))
        setError(
          failure instanceof BackupValidationError
            ? failure.message
            : "Operation could not be confirmed. Refresh and check saved records before retrying.",
        );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const conflicts = preview
    ? Object.values(preview).reduce((n, v) => n + v.conflicts, 0)
    : 0;
  return (
    <WorkspacePage connected title="Settings" description="">
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      {query.isPending ? (
        <p role="status">Loading church profile…</p>
      ) : query.isError || !query.data ? (
        <p role="alert">
          Church settings unavailable.{" "}
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </p>
      ) : (
        <div className="workspace-grid settings-grid">
          <Panel title="Church Profile">
            <ProfileForm
              key={query.data.updated_at}
              profile={query.data}
              busy={busy}
              onSave={(p) =>
                run(() => repository.save(p), "Church profile saved.")
              }
            />
          </Panel>
          <Panel title="Backup and Data">
            <p className="field-hint">
              Backups contain private church records. Store downloaded files
              securely.
            </p>
            <div className="backup-actions">
              <MobileExportAction>
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const epoch = privateCacheEpoch(client),
                        b = await repository.backup();
                      if (epoch !== privateCacheEpoch(client)) return;
                      const text = JSON.stringify(b);
                      parseBackup(text);
                      downloadBlob(
                        new Blob([text], {
                          type: "application/json",
                        }),
                        `irm-church-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
                      );
                    }, "Backup downloaded.")
                  }
                >
                  Download Backup
                </Button>
              </MobileExportAction>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                Restore from Backup
              </Button>
              <input
                ref={file}
                hidden
                type="file"
                accept=".json,application/json"
                aria-label="Choose backup file"
                onChange={async (e) => {
                  const selected = e.target.files?.[0];
                  e.target.value = "";
                  if (!selected) return;
                  setError("");
                  setBackup(undefined);
                  setPreview(undefined);
                  setRestoreProfile(false);
                  if (selected.size > BACKUP_MAX_BYTES) {
                    setError("Choose a backup smaller than 20 MB.");
                    return;
                  }
                  const epoch = privateCacheEpoch(client);
                  setBusy(true);
                  try {
                    const b = parseBackup(await selected.text()),
                      p = await repository.preview(b);
                    if (epoch !== privateCacheEpoch(client)) return;
                    setBackup(b);
                    setPreview(p);
                    setPhrase("");
                    setMode("restore");
                  } catch (failure) {
                    if (epoch !== privateCacheEpoch(client)) return;
                    setError(
                      failure instanceof BackupValidationError
                        ? failure.message
                        : "Backup is invalid or could not be checked. Nothing was restored.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </div>
            <div className="danger-zone">
              <h3>Erase All Records</h3>
              <p>
                Deletes members, services, attendance and giving. Administrator
                accounts, church profile, groups and audit records are
                preserved.
              </p>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  setPhrase("");
                  setError("");
                  setMode("erase");
                }}
              >
                Erase All Records
              </Button>
            </div>
          </Panel>
        </div>
      )}
      {mode && (
        <Modal
          open
          title={
            mode === "erase"
              ? "Erase church records?"
              : "Restore backup preview"
          }
          busy={busy}
          onClose={close}
        >
          <div className="confirmation-content">
            {mode === "erase" ? (
              <>
                <p>
                  Download a backup before proceeding. This cannot be undone
                  without a valid backup.
                </p>
                <p>Your administrator account and access will remain intact.</p>
              </>
            ) : (
              <>
                <p>
                  Merge only: identical records are skipped. Existing records
                  are never overwritten. Conflicts block the entire restore.
                </p>
                <ul>
                  {preview &&
                    Object.entries(preview).map(([key, v]) => (
                      <li key={key}>
                        {key}: {v.new} new, {v.existing} existing, {v.conflicts}{" "}
                        conflicts
                      </li>
                    ))}
                </ul>
                <Checkbox
                  label="Restore church profile from backup"
                  checked={restoreProfile}
                  onChange={(e) => setRestoreProfile(e.target.checked)}
                />
                {restoreProfile && backup && query.data && (
                  <dl>
                    {(
                      [
                        ["Church name", "church_name"],
                        ["Pastor", "pastor"],
                        ["Address", "address"],
                      ] as const
                    ).map(([label, key]) => (
                      <div key={key}>
                        <dt>{label}</dt>
                        <dd>
                          {query.data[key]} → {String(backup.church[key])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            )}
            <TextField
              label={`Type ${mode === "erase" ? "ERASE CHURCH RECORDS" : "RESTORE CHURCH BACKUP"} to confirm`}
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
            />
            {error && (
              <p role="alert" className="field-error">
                {error}
              </p>
            )}
            <div className="member-form-actions">
              <Button variant="quiet" disabled={busy} onClick={close}>
                Cancel
              </Button>
              <Button
                variant={mode === "erase" ? "destructive" : "primary"}
                loading={busy}
                disabled={
                  phrase !==
                    (mode === "erase"
                      ? "ERASE CHURCH RECORDS"
                      : "RESTORE CHURCH BACKUP") ||
                  (mode === "restore" && conflicts > 0)
                }
                onClick={() =>
                  void run(
                    () =>
                      mode === "erase"
                        ? repository.erase(phrase)
                        : repository.restore(
                            backup!,
                            phrase,
                            restoreProfile,
                            query.data!.updated_at,
                          ),
                    mode === "erase"
                      ? "Church records erased. Administrator access preserved."
                      : "Backup restored.",
                  )
                }
              >
                {mode === "erase" ? "Erase records" : "Restore backup"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </WorkspacePage>
  );
}
