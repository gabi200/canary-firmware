export type OledState = "off" | "normal" | "warning" | "danger";

/* Mirrors air_sensor/DisplayModel.cpp: a status row, then either the four reading
   rows or the alert screen. Values come from the real recordings (cooking baseline,
   smoke run of 2026-10-28). The SSD1306 is 128 x 64; drawn here at 2x, 256 x 128. */
const SCREENS: Record<Exclude<OledState, "off">, { big?: string; lines: [string, string][] }> = {
  normal: {
    lines: [
      ["CO    0 ppm", "ok"],
      ["Gas   369", "ok"],
      ["PM2.5 17 PM10 17", "ok"],
      ["23.2C 52%", "occupied"],
    ],
  },
  warning: { big: "WARNING", lines: [["Smoke or dust (PM)", ""], ["PM2.5 83 PM10 90", ""], ["Alarm if it rises", ""]] },
  danger: { big: "DANGER", lines: [["Smoke or dust (PM)", ""], ["PM2.5 1158 PM10 2051", ""], ["Alarm sounding", ""]] },
};

export const OLED_INK = "#62cdff";
export const OLED_W = 256;
export const OLED_H = 128;

/** Draws one screen; `status` is the firmware's status row ("WiFi -52dBm" / "Hub OK", or "No WiFi" / "Hub lost"). */
export function drawOled(
  ctx: CanvasRenderingContext2D,
  state: OledState,
  inverted: boolean,
  status: [string, string] = ["WiFi -52dBm", "Hub OK"],
) {
  const W = OLED_W;
  const fg = inverted ? "#000" : OLED_INK;
  ctx.fillStyle = inverted ? OLED_INK : "#000";
  ctx.fillRect(0, 0, W, OLED_H);
  if (state === "off") return;
  const screen = SCREENS[state];
  ctx.fillStyle = fg;
  ctx.textBaseline = "top";
  ctx.font = "bold 14px ui-monospace, Menlo, Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText(status[0], 4, 2);
  ctx.textAlign = "right";
  ctx.fillText(status[1], W - 4, 2);
  ctx.fillRect(0, 19, W, 2);
  if (screen.big) {
    ctx.textAlign = "center";
    ctx.font = "bold 30px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText(screen.big, W / 2, 25);
    ctx.font = "bold 15px ui-monospace, Menlo, Consolas, monospace";
    screen.lines.forEach(([text], i) => ctx.fillText(text, W / 2, 60 + i * 21));
  } else {
    ctx.font = "bold 16px ui-monospace, Menlo, Consolas, monospace";
    screen.lines.forEach(([left, right], i) => {
      ctx.textAlign = "left";
      ctx.fillText(left, 4, 28 + i * 24);
      ctx.textAlign = "right";
      ctx.fillText(right, W - 4, 28 + i * 24);
    });
  }
  // Snap anti-aliased edges to whole pixels, like the real panel.
  const image = ctx.getImageData(0, 0, W, OLED_H);
  const d = image.data;
  const on = hex(inverted ? "#000000" : OLED_INK);
  const off = hex(inverted ? OLED_INK : "#000000");
  for (let i = 0; i < d.length; i += 4) {
    const lit = inverted ? d[i] + d[i + 1] + d[i + 2] < 300 : d[i] + d[i + 1] + d[i + 2] > 240;
    const c = lit ? on : off;
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
  }
  ctx.putImageData(image, 0, 0);
}

function hex(value: string): [number, number, number] {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
