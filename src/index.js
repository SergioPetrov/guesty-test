// Requests that match a file in public/ are served from there before this runs.
export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/hello") {
      return new Response("Hello World!");
    }
    return new Response("Not found", { status: 404 });
  },
};
