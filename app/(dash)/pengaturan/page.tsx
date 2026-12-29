import type { Metadata } from "next";
import { collabToken, whoAmI } from "@/lib/collab";
import { loadDb } from "@/lib/db";
import { readConfig } from "@/lib/itstrack/config";
import { PLATFORMS, type PlatformId } from "@/lib/itstrack/platforms";
import { readTelegram } from "@/lib/telegram";
import { DeleteButton } from "../../_dashboard/controls";
import { ItstrackForm } from "../../_dashboard/itstrack-form";
import { TelegramForm } from "../../_dashboard/telegram-form";
import { TokenForm } from "../../_dashboard/token-form";
import { Page } from "../../_dashboard/ui";
import { disconnectCollab, disconnectItstrack, disconnectTelegram } from "../actions";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  // halaman ini tidak memakai data dashboard, tapi tetap harus sudah login
  await loadDb();
  const telegram = readTelegram();
  const connection = await collabToken();
  const account = connection ? await whoAmI(connection.token).catch(() => null) : null;

  return (
    <Page title="Pengaturan">
      <section className="mt-6">
        <h2 className="text-lg font-bold">ActiveCollab</h2>
        <p className="mt-1">
          {!connection && "Belum terhubung. Token dipakai halaman Monitor Team, hanya untuk membaca."}
          {connection && !account && "Token tersimpan tetapi ditolak ActiveCollab. Isi ulang di bawah."}
          {account && `Terhubung sebagai ${account}.`}
          {connection?.source === "cred" && " Token diambil dari itsvibes Cred (collab_personal)."}
        </p>
        <TokenForm />
        {connection?.source === "pengaturan" && (
          <div className="mt-2 w-fit">
            <DeleteButton action={disconnectCollab} question="Hapus token tersimpan?" label="Hapus token" text="Hapus token" />
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold">Telegram</h2>
        <p className="mt-1">Jam 16.00 WIB di hari tenggat, task tim yang belum selesai dikabarkan ke sini.</p>
        <p className="mt-1 text-sm text-pencil">
          {telegram ? "Sudah diinputkan." : "Belum diinputkan."} Token dari @BotFather. Kirim pesan ke bot dulu, maka Chat ID boleh
          dikosongkan.
        </p>
        <TelegramForm chatId={telegram?.chatId} />
        {telegram && (
          <div className="mt-2 w-fit">
            <DeleteButton action={disconnectTelegram} question="Hapus config Telegram?" label="Hapus config Telegram" text="Hapus config" />
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold">itstrack</h2>
        <p className="mt-1">
          Config untuk perintah itstrack di terminal. Token dipakai untuk membaca, kecuali itstrack lotus init, add, dan
          link yang juga menulis ke Lotus.
        </p>
        {(Object.keys(PLATFORMS) as PlatformId[]).map((id) => {
          const { label, url, org, hint } = PLATFORMS[id];
          const saved = readConfig(id);
          return (
            <div key={id} className="mt-4 rounded-3xl border-2 border-line p-5">
              <h3 className="font-bold">{label}</h3>
              <p className="mt-1 text-sm text-pencil">
                {saved ? "Sudah diinputkan." : "Belum diinputkan."} {hint}
              </p>
              <ItstrackForm platform={id} url={saved?.url ?? url} org={org ? (saved?.org ?? org) : undefined} />
              {saved && (
                <div className="mt-2 w-fit">
                  <DeleteButton
                    action={disconnectItstrack.bind(null, id)}
                    question={`Hapus config ${label}?`}
                    label={`Hapus config ${label}`}
                    text="Hapus config"
                  />
                </div>
              )}
            </div>
          );
        })}
      </section>

    </Page>
  );
}
