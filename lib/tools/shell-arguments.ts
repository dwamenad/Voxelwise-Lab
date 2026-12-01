export function shellArgument(value: string): string {
  return "'" + value.replaceAll("'", "'\"'\"'") + "'";
}

export function workdirArgument(path: string): string {
  const value = path.trim();
  if (value === "~") return '"$HOME"';
  if (value.startsWith("~/")) return '"$HOME"/' + shellArgument(value.slice(2));
  return shellArgument(value);
}

export function commandInDirectory(command: string, directory: string): string {
  if (!directory.trim() || command.trimStart().startsWith("#!")) return command;
  return `cd -- ${workdirArgument(directory)} && {\n${command}\n}`;
}
