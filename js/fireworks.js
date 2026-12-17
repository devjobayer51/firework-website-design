/* fireworks.js — canvas fireworks engine.
   Adapted from the supplied fireworks.core.js resource: rockets rise
   from the bottom of the sky and burst into spreading sparks above.
   Theme hues are injected from main.js so the Change Color button
   recolors the fireworks together with the rest of the scene. */
(function (global) {
  "use strict";

  function Fireworks(canvas, options) {
    options = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hues = options.hues || [18, 32, 45, 55]; // golden defaults
    this.rockets = [];
    this.particles = [];
    this.maxParticles = 650;
    this.running = false;
    this.autoTimer = null;
    this.rafId = null;
    this.resize();
    var self = this;
    global.addEventListener("resize", function () { self.resize(); });
  }

  Fireworks.prototype.resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth || global.innerWidth;
    this.height = this.canvas.clientHeight || global.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Fireworks.prototype.setHues = function (hues) { this.hues = hues.slice(); };
  Fireworks.prototype.pickHue = function () {
    var base = this.hues[Math.floor(Math.random() * this.hues.length)];
    return base + (Math.random() * 24 - 12);
  };

  function Particle(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.size = 2; this.shrink = 0.97;
    this.resistance = 1; this.gravity = 0;
    this.alpha = 1; this.fade = 0;
    this.hue = 45; this.flicker = false;
  }
  Particle.prototype.update = function () {
    this.vx *= this.resistance;
    this.vy *= this.resistance;
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.size *= this.shrink;
    this.alpha -= this.fade;
  };
  Particle.prototype.exists = function () {
    return this.alpha >= 0.08 && this.size >= 0.8;
  };

  Particle.prototype.render = function (ctx) {
    if (!this.exists()) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var r = Math.max(this.size, 0.1);
    var g = ctx.createRadialGradient(this.x, this.y, 0.1, this.x, this.y, r);
    g.addColorStop(0.1, "rgba(255,255,255," + this.alpha + ")");
    g.addColorStop(0.75, "hsla(" + this.hue + ",100%,58%," + this.alpha + ")");
    g.addColorStop(1, "hsla(" + this.hue + ",100%,50%,0.08)");
    ctx.fillStyle = g;
    ctx.beginPath();
    var radius = this.flicker ? Math.random() * this.size : this.size;
    ctx.arc(this.x, this.y, Math.max(radius, 0.1), 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /* A rocket: a glowing spark that rises from below, then explodes. */
  function Rocket(x, startY, targetY, hue) {
    Particle.call(this, x, startY);
    this.targetY = targetY;
    this.hue = hue;
    this.size = 8;
    this.shrink = 0.999;
    this.gravity = 0.012;
    this.vy = -(Math.random() * 2.5 + 8.5);
    this.vx = Math.random() * 1.6 - 0.8;
    /* Aim the rise so it bursts near the requested height. */
    var rise = Math.max(startY - targetY, 80);
    this.vy = -Math.sqrt(2 * 0.055 * rise) - 1.2;
    this.gravity = 0.055;
  }
  Rocket.prototype = Object.create(Particle.prototype);
  Rocket.prototype.constructor = Rocket;

  Rocket.prototype.explode = function (engine) {
    var count = Math.floor(Math.random() * 50 + 95);
    for (var i = 0; i < count; i++) {
      var p = new Particle(this.x, this.y);
      var angle = Math.random() * Math.PI * 2;
      var speed = Math.cos(Math.random() * Math.PI / 2) * 7.5;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 9;
      p.gravity = 0.045;
      p.resistance = 0.955;
      p.shrink = Math.random() * 0.04 + 0.94;
      p.fade = Math.random() * 0.012 + 0.006;
      p.flicker = true;
      p.hue = Math.random() < 0.82 ? this.hue : engine.pickHue();
      engine.particles.push(p);
    }
  };

  /* Launch a rocket from the bottom toward (x, targetY). */
  Fireworks.prototype.launch = function (x, targetY) {
    if (typeof x !== "number") x = this.width * (0.15 + Math.random() * 0.7);
    if (typeof targetY !== "number") {
      targetY = this.height * (0.14 + Math.random() * 0.34);
    }
    targetY = Math.max(50, Math.min(targetY, this.height - 90));
    x = Math.max(24, Math.min(x, this.width - 24));
    this.rockets.push(new Rocket(x, this.height + 6, targetY, this.pickHue()));
  };

  /* Instant burst at a point (used for the opening celebration). */
  Fireworks.prototype.burstAt = function (x, y) {
    var rocket = new Rocket(x, y, y, this.pickHue());
    rocket.explode(this);
  };

  Fireworks.prototype.volley = function (count, spread) {
    var self = this;
    for (var i = 0; i < count; i++) {
      (function (delay) {
        setTimeout(function () {
          var x = self.width * (0.5 + (Math.random() - 0.5) * (spread || 0.8));
          self.launch(x);
        }, delay);
      })(i * 170);
    }
  };

  Fireworks.prototype.frame = function () {
    var ctx = this.ctx;
    /* Fade old trails while keeping the CSS sky visible. */
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.17)";
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    var keptRockets = [];
    for (var i = 0; i < this.rockets.length; i++) {
      var rocket = this.rockets[i];
      /* Leave a small spark trail while rising. */
      var trail = new Particle(rocket.x, rocket.y);
      trail.size = 4.5; trail.shrink = 0.9; trail.fade = 0.05;
      trail.hue = rocket.hue; trail.alpha = 0.75;
      this.particles.push(trail);

      rocket.update();
      rocket.render(ctx);
      if (rocket.y <= rocket.targetY || rocket.vy >= -0.4) {
        rocket.explode(this);
      } else {
        keptRockets.push(rocket);
      }
    }
    this.rockets = keptRockets;

    var kept = [];
    for (var j = 0; j < this.particles.length; j++) {
      var p = this.particles[j];
      p.update();
      if (p.exists()) { p.render(ctx); kept.push(p); }
    }
    this.particles = kept;
    while (this.particles.length > this.maxParticles) this.particles.shift();
  };

  Fireworks.prototype.start = function (autoEveryMs) {
    if (this.running) return;
    this.running = true;
    var self = this;
    (function loop() {
      if (!self.running) return;
      self.frame();
      self.rafId = global.requestAnimationFrame(loop);
    })();
    if (autoEveryMs) {
      this.autoTimer = setInterval(function () { self.launch(); }, autoEveryMs);
    }
  };

  Fireworks.prototype.stop = function () {
    this.running = false;
    if (this.autoTimer) clearInterval(this.autoTimer);
    if (this.rafId) global.cancelAnimationFrame(this.rafId);
  };

  global.FireworksEngine = Fireworks;
})(window);
