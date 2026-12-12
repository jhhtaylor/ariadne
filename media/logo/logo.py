# The Ariadne logo: one thread draws the A and winds up into a ball of yarn where the crossbar would be.
#   manim -s -q h -o ariadne logo.py Badge     the icon, 1000 px with a transparent corner
#   manim -q h -o ariadne-draw logo.py Draw    the drawing animation, with alpha, for the trailer
#   python3 logo.py                            ../icon.svg for the activity bar
import numpy as np
from manim import *

ORANGE_BG = "#FF914D"
INK = "#000000"
W = 36  # about 22 px at 500 px, between the Pathfinder (19) and Tabstronaut (29) line weights

config.pixel_width = config.pixel_height = 1000
config.frame_width = config.frame_height = 8
config.transparent = True


def ink(m, w=W):
    m.set_fill(opacity=0).set_stroke(INK, w)
    m.cap_style = CapStyleType.ROUND
    m.joint_type = LineJointType.ROUND
    return m


def wrap(big_c, big_r, c, r):
    """The arc of a big circle that lies inside the ball (centre c, radius r)."""
    big_c, c = np.array([*big_c, 0.0]), np.array([*c, 0.0])
    d = np.linalg.norm(c - big_c)
    phi = np.arccos(np.clip((big_r**2 + d**2 - r**2) / (2 * big_r * d), -1, 1))
    base = np.arctan2(*(c - big_c)[1::-1])
    return ink(Arc(radius=big_r, start_angle=base - phi, angle=2 * phi, arc_center=big_c), W * 0.62)


def family(c, r, angle_deg, offsets, dist=2.2):
    """Wraps whose big circles sit outside the ball in one direction, so they bow like threads round a sphere."""
    cx, cy = c
    a = np.radians(angle_deg)
    centre = (cx + dist * r * np.cos(a), cy + dist * r * np.sin(a))
    return [wrap(centre, dist * r + o * r, c, r * 0.93) for o in offsets]


def yarn_ball(c, r, wraps=(-0.5, 0.0, 0.5)):
    cx, cy = c
    g = VGroup(*family(c, r, -145, wraps, dist=2.0))
    for m in g:
        m.set_stroke(width=W * 0.5)
    g.add(ink(Circle(radius=r, arc_center=[cx, cy, 0])))
    return g


LEG = dict(cx=0.0, apex_y=2.75, foot_y=-2.5, half=2.2)
HALF_STROKE = W / 200  # Manim strokes are W/100 frame units wide


def leg_half_width(y, cx, apex_y, foot_y, half):
    return half * (apex_y - y) / (apex_y - foot_y)


def inscribed_ball(y, overlap=0.04, a=LEG):
    """A ball centred at height y whose outline just meets both legs, so it reads as the crossbar."""
    hw = leg_half_width(y, **a)
    cos_t = (a["apex_y"] - a["foot_y"]) / np.hypot(a["half"], a["apex_y"] - a["foot_y"])
    return (a["cx"], y), hw * cos_t - 2 * HALF_STROKE + overlap


def thread_a(ball, r, a=LEG):
    """One thread: up the left leg, over the top, down the right leg, then back into the ball."""
    cx, apex_y, foot_y, half = a["cx"], a["apex_y"], a["foot_y"], a["half"]
    lf, top, rf = np.array([cx - half, foot_y, 0]), np.array([cx, apex_y, 0]), np.array([cx + half, foot_y, 0])
    p = VMobject()
    p.set_points_as_corners([lf, top, rf])
    bx, by = ball
    leg_dir = (rf - top) / np.linalg.norm(rf - top)
    # leaves the right foot, swings in close to the leg, and winds up into the underside of the ball
    ang = np.radians(-75)
    end = np.array([bx + r * np.cos(ang), by + r * np.sin(ang), 0])
    p.add_cubic_bezier_curve_to(rf + leg_dir * 0.3, end + [0.55, -0.95, 0], end)
    return ink(p)


def mark(wraps=(-0.5, 0.0, 0.5)):
    c, r = inscribed_ball(-0.55)
    return VGroup(thread_a(c, r), yarn_ball(c, r, wraps)).move_to(ORIGIN)


def background():
    return Circle(radius=3.98, fill_color=ORANGE_BG, fill_opacity=1, stroke_width=0)


class Badge(Scene):
    """The extension icon: the mark on the orange circle."""
    def construct(self):
        self.add(background(), mark())


class Draw(Scene):
    """The thread draws the A, then the ball winds up. For the trailer."""
    def construct(self):
        self.add(background())
        m = mark()
        thread, ball = m
        self.play(Create(thread), run_time=1.8, rate_func=smooth)
        self.play(Create(ball[-1]), LaggedStart(*[Create(w) for w in ball[:-1]], lag_ratio=0.2), run_time=0.9)
        self.wait(0.8)


def to_svg(group, path, pad=0.25):
    """Writes the mark as stroked SVG paths, for the single-colour activity bar icon."""
    items = [m for m in group.family_members_with_points()]
    pts = np.concatenate([m.points for m in items])
    x0, x1 = pts[:, 0].min() - pad, pts[:, 0].max() + pad
    y0, y1 = pts[:, 1].min() - pad, pts[:, 1].max() + pad
    side = max(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    vb = f"{cx - side / 2:.3f} {-cy - side / 2:.3f} {side:.3f} {side:.3f}"
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="24" height="24" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">']
    for m in items:
        d, last = [], None
        for a0, h0, h1, a1 in m.get_cubic_bezier_tuples():
            if last is None or np.linalg.norm(a0 - last) > 1e-6:
                d.append(f"M{a0[0]:.3f} {-a0[1]:.3f}")
            d.append(f"C{h0[0]:.3f} {-h0[1]:.3f} {h1[0]:.3f} {-h1[1]:.3f} {a1[0]:.3f} {-a1[1]:.3f}")
            last = a1
        out.append(f'<path stroke-width="{m.get_stroke_width() / 100:.3f}" d="{"".join(d)}"/>')
    out.append("</svg>")
    open(path, "w").write("\n".join(out) + "\n")


if __name__ == "__main__":
    # the activity bar draws this at 24 px, so it drops the wraps and uses heavier lines
    icon = mark(wraps=())
    for m in icon.family_members_with_points():
        m.set_stroke(width=m.get_stroke_width() * 1.7)
    to_svg(icon, "../icon.svg")
