// The snow on the ground, stored as a row of columns, each with a height.
// There is no drawing in here, which is what makes it easy to test.
class Snow {
  constructor(width, max, columnWidth = 8) {
    this.columnWidth = columnWidth;
    this.max = max;
    this.heights = new Array(Math.ceil(width / columnWidth) + 1).fill(0);
  }

  fill(depth) {
    this.heights = this.heights.map((_, i) => depth + Math.sin(i * 0.35) * depth * 0.2);
  }

  // Change the width (the window was resized) and keep the shape of the pile.
  resize(width) {
    const old = this.heights;
    const count = Math.ceil(width / this.columnWidth) + 1;
    this.heights = Array.from({ length: count }, (_, i) =>
      old[Math.round((i / (count - 1)) * (old.length - 1))]);
  }

  heightAt(x) {
    const i = Math.round(x / this.columnWidth);
    return this.heights[Math.max(0, Math.min(this.heights.length - 1, i))];
  }

  // A flake lands. `area` is how much snow it brings.
  land(x, area) {
    const middle = Math.round(x / this.columnWidth);
    for (let i = middle - 1; i <= middle + 1; i++) {
      if (i < 0 || i >= this.heights.length) continue;
      this.heights[i] = Math.min(this.max, this.heights[i] + area / 3 / this.columnWidth);
    }
  }

  // Drag a tool `distance` pixels while it is centred on x.
  // Returns how much snow was removed.
  sweep(x, distance, tool) {
    let removed = 0;
    for (let i = 0; i < this.heights.length; i++) {
      const offset = (i * this.columnWidth - x) / tool.radius;
      if (Math.abs(offset) >= 1) continue;
      const strength = 1.5 * (1 - offset * offset);   // strongest in the middle
      const wanted = tool.depthPerPass * (distance / (2 * tool.radius)) * strength;
      const taken = Math.min(this.heights[i], wanted);
      this.heights[i] -= taken;
      removed += taken * this.columnWidth;
    }
    return removed;
  }

  // Steep walls of snow collapse sideways.
  settle() {
    const steepest = 4;
    for (let i = 1; i < this.heights.length; i++) {
      const gap = this.heights[i] - this.heights[i - 1];
      if (Math.abs(gap) <= steepest) continue;
      const moved = (Math.abs(gap) - steepest) * 0.25 * Math.sign(gap);
      this.heights[i] -= moved;
      this.heights[i - 1] += moved;
    }
  }

  average() {
    return this.heights.reduce((sum, h) => sum + h, 0) / this.heights.length;
  }
}

if (typeof module !== 'undefined') module.exports = { Snow };
