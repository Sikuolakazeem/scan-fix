import handler from "@tanstack/react-start/server-entry";

export default {
  fetch(request: Request, env: unknown, ctx: unknown) {
    return (handler as any).fetch(request, env, ctx);
  },
};
