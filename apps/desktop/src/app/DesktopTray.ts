import type { DesktopTrayRecentItem } from "@deckcode/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as Electron from "electron";

import * as ElectronApp from "../electron/ElectronApp.ts";
import * as DesktopWindow from "../window/DesktopWindow.ts";
import * as DesktopEnvironment from "./DesktopEnvironment.ts";
import { makeComponentLogger } from "./DesktopObservability.ts";
import * as DesktopState from "./DesktopState.ts";
import { buildTrayMenuTemplate, MAX_TRAY_RECENT_ITEMS } from "./trayMenu.ts";

export class DesktopTray extends Context.Service<
  DesktopTray,
  {
    readonly setRecentItems: (items: ReadonlyArray<DesktopTrayRecentItem>) => Effect.Effect<void>;
  }
>()("@deckcode/desktop/app/DesktopTray") {}

const { logWarning: logTrayWarning } = makeComponentLogger("desktop-tray");

class DesktopTrayCreateError extends Schema.TaggedError<DesktopTrayCreateError>()(
  "DesktopTrayCreateError",
  { cause: Schema.Defect() },
) {}

const make = Effect.gen(function* () {
  const app = yield* ElectronApp.ElectronApp;
  const environment = yield* DesktopEnvironment.DesktopEnvironment;
  const desktopState = yield* DesktopState.DesktopState;
  const desktopWindow = yield* DesktopWindow.DesktopWindow;
  const fs = yield* FileSystem.FileSystem;
  const services = yield* Effect.context<never>();
  const runFork = <A, E>(effect: Effect.Effect<A, E>) =>
    Effect.runForkWith(services)(effect.pipe(Effect.ignoreCause));

  const recentItemsRef = yield* Ref.make<ReadonlyArray<DesktopTrayRecentItem>>([]);

  const iconCandidates = environment.resolveResourcePathCandidates("icon.png");
  let iconImage = Electron.nativeImage.createEmpty();
  for (const candidate of iconCandidates) {
    const exists = yield* fs.exists(candidate).pipe(Effect.orElseSucceed(() => false));
    if (!exists) continue;
    const loaded = Electron.nativeImage.createFromPath(candidate);
    if (!loaded.isEmpty()) {
      const size = environment.platform === "linux" ? 22 : 16;
      iconImage = loaded.resize({ width: size, height: size });
      break;
    }
  }

  let tray: Electron.Tray | null = null;
  const rebuildMenu = (items: ReadonlyArray<DesktopTrayRecentItem>) => {
    if (!tray || tray.isDestroyed()) return;
    const menu = Electron.Menu.buildFromTemplate(
      buildTrayMenuTemplate(items, {
        onCommand: (command) => runFork(desktopWindow.dispatchTrayCommand(command)),
        onQuit: () => runFork(app.quit),
      }),
    );
    tray.setContextMenu(menu);
  };

  yield* Effect.acquireRelease(
    Effect.gen(function* () {
      yield* app.whenReady;
      const created = yield* Effect.try({
        try: () => {
          const instance = new Electron.Tray(iconImage);
          instance.setToolTip(environment.displayName);
          return instance;
        },
        catch: (cause) => new DesktopTrayCreateError({ cause }),
      }).pipe(
        Effect.catch((cause) =>
          logTrayWarning("failed to create desktop tray icon", { cause }).pipe(Effect.as(null)),
        ),
      );
      tray = created;
      if (!created) return;
      yield* Ref.set(desktopState.hasTray, true);
      created.on("click", () => {
        runFork(desktopWindow.activate);
      });
      rebuildMenu(yield* Ref.get(recentItemsRef));
    }),
    () =>
      Effect.gen(function* () {
        yield* Ref.set(desktopState.hasTray, false);
        const current = tray;
        tray = null;
        if (current && !current.isDestroyed()) {
          current.destroy();
        }
      }),
  );

  return DesktopTray.of({
    setRecentItems: Effect.fn("desktop.tray.setRecentItems")(function* (items) {
      const bounded = items.slice(0, MAX_TRAY_RECENT_ITEMS);
      yield* Ref.set(recentItemsRef, bounded);
      rebuildMenu(bounded);
    }),
  });
});

export const layer = Layer.effect(DesktopTray, make);
