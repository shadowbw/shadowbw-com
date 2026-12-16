// Serve the static site; send www.shadowbw.com to the bare domain (301).
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.shadowbw.com') {
      url.hostname = 'shadowbw.com';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
