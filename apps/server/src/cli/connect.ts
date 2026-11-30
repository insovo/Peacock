import * as Effect from "effect/Effect";
import { Argument, Command } from "effect/cli";
import * as CliError from "effect/cli/CliError";

const message =
  "Peacock Connect has been removed. Run `peacock up --lan` for local network access.";

export const connectCommand = Command.make("connect", {
  command: Argument.String("command").pipe(Argument.variadic),
}).pipe(
  Command.withDescription(message),
  Command.unlisted,
  Command.withHandler(() =>
    Effect.fail(
      new CliError.ShowHelp({
        commandPath: ["peacock", "connect"],
        errors: [new CliError.UserError({ cause: "connect", userMessage: message })],
      }),
    ),
  ),
);
