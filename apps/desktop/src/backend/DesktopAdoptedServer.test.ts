import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as TestClock from "effect/testing/TestClock";

import { pollForServer } from "./DesktopAdoptedServer.ts";

const serverUpAfter = (attempts: number) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make(0);
    const findOnce = Ref.updateAndGet(calls, (n) => n + 1).pipe(
      Effect.map((n) => (n >= attempts ? Option.some("adopted") : Option.none())),
    );
    return { calls, findOnce };
  });

describe("pollForServer", () => {
  it.effect("adopts a server that comes up while the desktop waits for it", () =>
    Effect.gen(function* () {
      const { calls, findOnce } = yield* serverUpAfter(5);
      const fiber = yield* pollForServer(findOnce).pipe(Effect.forkChild);
      yield* TestClock.adjust(Duration.seconds(4));
      assert.deepStrictEqual(yield* Fiber.join(fiber), Option.some("adopted"));
      assert.strictEqual(yield* Ref.get(calls), 5);
    }),
  );

  it.effect("gives up once the wait runs out so the desktop can spawn its own server", () =>
    Effect.gen(function* () {
      const { calls, findOnce } = yield* serverUpAfter(Number.POSITIVE_INFINITY);
      const fiber = yield* pollForServer(findOnce).pipe(Effect.forkChild);
      yield* TestClock.adjust(Duration.seconds(30));
      assert.deepStrictEqual(yield* Fiber.join(fiber), Option.none());
      assert.isAtMost(yield* Ref.get(calls), 31);
    }),
  );
});
