const { COLORS } = require("../../utils/orpheus-ui");

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

Component({
  properties: {
    value: { type: Number, value: 0 },
    total: { type: Number, value: 0 },
    size: { type: String, value: "mini" },
    label: { type: String, value: "完成进度" },
    completionNode: { type: Boolean, value: true },
    celebratory: { type: Boolean, value: false }
  },

  data: {
    accessibilityLabel: "完成进度 0 / 0",
    isComplete: false
  },

  observers: {
    "value,total,size,completionNode": function redrawRing() {
      this.scheduleDraw();
    },
    "value,total,label": function updateAccessibilityLabel(value, total, label) {
      const safeTotal = Number(total) || 0;
      const safeValue = Number(value) || 0;
      this.setData({
        accessibilityLabel: `${label || "完成进度"} ${safeValue} / ${safeTotal}`,
        isComplete: safeTotal > 0 && safeValue >= safeTotal
      });
    }
  },

  lifetimes: {
    ready() {
      this.scheduleDraw();
    }
  },

  methods: {
    scheduleDraw() {
      if (!this.data || Number(this.data.total) <= 0 || typeof wx === "undefined") return;
      wx.nextTick(() => this.drawRing());
    },

    drawRing() {
      const total = Number(this.data.total);
      if (!Number.isFinite(total) || total <= 0) return;
      const value = clamp(Number(this.data.value) || 0, 0, total);
      const ratio = value / total;
      this.createSelectorQuery()
        .select("#progress-ring-canvas")
        .fields({ node: true, size: true })
        .exec((results) => {
          const result = results?.[0];
          const canvas = result?.node;
          if (!canvas || !result.width || !result.height) return;
          const windowInfo = typeof wx.getWindowInfo === "function" ? wx.getWindowInfo() : {};
          const pixelRatio = Number(windowInfo.pixelRatio) || 1;
          canvas.width = result.width * pixelRatio;
          canvas.height = result.height * pixelRatio;
          const context = canvas.getContext("2d");
          context.scale(pixelRatio, pixelRatio);

          const centerX = result.width / 2;
          const centerY = result.height / 2;
          const lineWidth = this.data.size === "main" ? 9 : 7;
          const radius = Math.max(0, Math.min(centerX, centerY) - lineWidth);
          const startAngle = -Math.PI / 2;
          const endAngle = startAngle + Math.PI * 2 * ratio;

          context.clearRect(0, 0, result.width, result.height);
          context.lineCap = "round";
          context.lineWidth = lineWidth;
          context.strokeStyle = COLORS.border;
          context.beginPath();
          context.arc(centerX, centerY, radius, 0, Math.PI * 2);
          context.stroke();

          if (ratio > 0) {
            context.strokeStyle = COLORS.brandPrimary;
            context.beginPath();
            context.arc(centerX, centerY, radius, startAngle, endAngle);
            context.stroke();
          }

          if (this.data.completionNode && ratio >= 1) {
            context.fillStyle = COLORS.growthCoral;
            context.beginPath();
            context.arc(centerX + Math.cos(endAngle) * radius, centerY + Math.sin(endAngle) * radius, lineWidth * 0.72, 0, Math.PI * 2);
            context.fill();
          }
        });
    }
  }
});
