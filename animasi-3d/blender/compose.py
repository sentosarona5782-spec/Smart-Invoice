import cairo, subprocess, sys, os, glob, math
D = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 24
files = sorted(glob.glob(D + "/frames/f_*.png"))
only = [int(x) for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else None
NAVY = (19/255, 50/255, 77/255); GOLD = (1, .79, .29); WHITE = (1, 1, 1)
def cl(v): return min(1, max(0, v))
def seg(t, a, b): return cl((t-a)/(b-a))
def eio(x): return 4*x**3 if x < .5 else 1-(-2*x+2)**3/2
def rr(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x+w-r, y+r, r, -math.pi/2, 0); c.arc(x+w-r, y+h-r, r, 0, math.pi/2)
    c.arc(x+r, y+h-r, r, math.pi/2, math.pi); c.arc(x+r, y+r, r, math.pi, 1.5*math.pi); c.close_path()
def text(c, s, x, y, size, col, bold=True, anchor="c", alpha=1):
    c.select_font_face("DejaVu Sans", 0, 1 if bold else 0); c.set_font_size(size)
    e = c.text_extents(s); xx = x - (e.x_advance/2 if anchor == "c" else 0)
    c.move_to(xx, y); c.set_source_rgba(*col, alpha); c.show_text(s); return e
def pill(c, s, cx, cy, size, bg, fg, pad=30, alpha=1, shadow=False):
    c.select_font_face("DejaVu Sans", 0, 1); c.set_font_size(size); e = c.text_extents(s)
    w, h = e.x_advance+2*pad, size*1.7
    if shadow: rr(c, cx-w/2+3, cy-h/2+6, w, h, h/2); c.set_source_rgba(0, 0, 0, .18*alpha); c.fill()
    rr(c, cx-w/2, cy-h/2, w, h, h/2); c.set_source_rgba(*bg, alpha); c.fill()
    text(c, s, cx, cy+size*.36, size, fg, alpha=alpha)
STEPS = [(0, "1", "Denah 2D"), (3.6, "2", "Dinding naik 3 m"), (6.6, "3", "Jendela & pintu"), (8.4, "4", "Tata ruang & perabot"),
         (11.0, "5", "Pasang atap & kanopi"), (13.5, "6", "Hasil jadi 360°")]
def overlay(c, t):
    # top gradient for legibility
    g = cairo.LinearGradient(0, 0, 0, 470); g.add_color_stop_rgba(0, 1, 1, 1, .85); g.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.rectangle(0, 0, W, 470); c.set_source(g); c.fill()
    pill(c, "CV GRIYA MITRA SENTOSA", W/2, 120, 30, NAVY, WHITE)
    text(c, "Rumah 6×10 m", W/2, 260, 84, NAVY)
    text(c, "2 Kamar Tidur · Carport · Taman", W/2, 325, 40, (.17, .37, .53))
    # step label
    cur = STEPS[0]; ts = 0
    for st in STEPS:
        if t >= st[0]: cur = st; ts = st[0]
    a = eio(seg(t, ts, ts+.35)) * (1 - seg(t, 18.2, 18.6))
    if a > 0:
        c.save(); c.translate(0, (1-a)*30)
        s = f"{cur[1]}  ·  {cur[2]}"; c.select_font_face("DejaVu Sans", 0, 1); c.set_font_size(46)
        w = c.text_extents(s).x_advance + 90; rr(c, W/2-w/2, 1470, w, 86, 24); c.set_source_rgba(*NAVY, .92*a); c.fill()
        e1 = text(c, cur[1], W/2-w/2+45, 1530, 46, GOLD, anchor="l", alpha=a)
        text(c, "  ·  " + cur[2], W/2-w/2+45+e1.x_advance, 1530, 46, WHITE, anchor="l", alpha=a)
        c.restore()
    pill(c, "@jasabangunrumahcirebon", W/2, 1780, 36, WHITE, NAVY, shadow=True)
    e = eio(seg(t, 18.5, 19.2))
    if e > 0:
        c.rectangle(0, 0, W, H); c.set_source_rgba(*NAVY, .9*e); c.fill()
        text(c, "KONSULTASI GRATIS", W/2, 700, 46, GOLD, alpha=e)
        text(c, "Wujudkan", W/2, 820, 92, WHITE, alpha=e); text(c, "Rumah Impian", W/2, 925, 92, WHITE, alpha=e)
        text(c, "Desain · RAB · Bangun", W/2, 1010, 44, WHITE, bold=False, alpha=e)
        pill(c, "WA 0877-2187-6818", W/2, 1140, 54, (.145, .83, .4), WHITE, pad=50, alpha=e)
        text(c, "@jasabangunrumahcirebon", W/2, 1270, 44, WHITE, alpha=e)
        text(c, "CV GRIYA MITRA SENTOSA", W/2, 1340, 34, GOLD, alpha=e)
if only:
    for i in only:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
        im = cairo.ImageSurface.create_from_png(files[i]); c.save(); c.scale(W/im.get_width(), H/im.get_height())
        c.set_source_surface(im); c.paint(); c.restore(); overlay(c, i/FPS); s.write_to_png(f"{D}/prev_c_{i}.png")
    sys.exit()
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-stream_loop", "-1", "-i", os.path.join(D, "music.wav"),
     "-filter_complex", "[1:a]atrim=0:20,volume=1.6,afade=t=in:d=1,afade=t=out:st=18:d=2[a]", "-map", "0:v", "-map", "[a]",
     "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-shortest",
     D + "/rumah_6x10_blender_3d_9x16.mp4"], stdin=subprocess.PIPE)
for i, f in enumerate(files):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    im = cairo.ImageSurface.create_from_png(f); c.save(); c.scale(W/im.get_width(), H/im.get_height())
    p = cairo.SurfacePattern(im); p.set_filter(cairo.FILTER_BEST); c.set_source(p); c.paint(); c.restore()
    overlay(c, i/FPS); ff.stdin.write(bytes(s.get_data()))
ff.stdin.close(); ff.wait(); print("done", len(files))
