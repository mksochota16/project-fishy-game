#!/usr/bin/env gjs
/*
 * Headless-ish page snapshots with WebKitGTK (Safari's engine), for checking
 * the game without a phone. Renders in an offscreen window (nothing appears
 * on screen).
 *
 *   gjs tools/wkshot.js URL OUT.png [WIDTH] [HEIGHT] [WAIT_SECONDS] [JS]
 *
 * After WAIT_SECONDS it saves a PNG of the page and, if JS is given, prints
 * the result of evaluating it (e.g. "document.body.innerText").
 */
imports.gi.versions.Gtk = '3.0';
imports.gi.versions.WebKit2 = '4.1';
const { GLib } = imports.gi;
// software rendering: works without a GL-capable display
GLib.setenv('WEBKIT_DISABLE_COMPOSITING_MODE', '1', false);
GLib.setenv('WEBKIT_DISABLE_DMABUF_RENDERER', '1', false);
const { Gtk, WebKit2 } = imports.gi;

const [url, out, w = '844', h = '390', wait = '6', js = ''] = ARGV;
if (!url || !out) {
  printerr('usage: gjs tools/wkshot.js URL OUT.png [WIDTH] [HEIGHT] [WAIT_SECONDS] [JS]');
  imports.system.exit(2);
}

Gtk.init(null);
const win = new Gtk.OffscreenWindow();
win.set_default_size(Number(w), Number(h));
const ctx = WebKit2.WebContext.new_ephemeral();   // fresh storage every run
const view = new WebKit2.WebView({ web_context: ctx });
const settings = view.get_settings();
settings.set_enable_write_console_messages_to_stdout(true);
settings.set_enable_developer_extras(true);
view.set_size_request(Number(w), Number(h));
win.add(view);
win.show_all();

let done = false;
const finish = (code) => { if (!done) { done = true; Gtk.main_quit(); imports.system.exit(code); } };

function snapshot() {
  view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, null, (v, res) => {
    try {
      const surface = view.get_snapshot_finish(res);
      surface.writeToPNG(out);
    } catch (e) { printerr('snapshot failed: ' + e.message); }
    if (!js) { finish(0); return; }
    view.evaluate_javascript(js, -1, null, null, null, (v2, r2) => {
      try {
        const val = view.evaluate_javascript_finish(r2);
        print(val.to_string());
      } catch (e) { printerr('js failed: ' + e.message); }
      finish(0);
    });
  });
}

view.connect('load-changed', (v, ev) => {
  if (ev === WebKit2.LoadEvent.FINISHED) GLib.timeout_add(GLib.PRIORITY_DEFAULT, Number(wait) * 1000, () => { snapshot(); return false; });
});
view.connect('load-failed', (v, ev, uri, err) => { printerr('load failed: ' + err.message); finish(1); return false; });
GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, Number(wait) + 60, () => { printerr('timeout'); finish(1); return false; });
view.load_uri(url);
Gtk.main();
