// Clean, working p5 sketch with 5 sliding horizontal lines
let mySong;
let fft;
let playing = false;

// amplitude analyzer and ellipses
let amp;
const NUM_ELLIPSES = 8;
let ellipses = [];

// sliding lines data
const NUM_LINES = 12;
let lines = [];
// undulating vertical lines
const NUM_VLINES = 6;
let vlines = [];
// bright horizontal ellipses
const NUM_HELLIPSES = 8;
let hellipses = [];

function preload() {
  // Load the mp3 that is present in the project folder.
  // The file in the workspace is named: "Tame Impala - Gossip (Audio).mp3"
  mySong = loadSound('Tame Impala - Gossip (Audio).mp3');
}

function setup() {
  createCanvas(800, 400);
  fft = new p5.FFT();
  amp = new p5.Amplitude();

  // initialize sliding horizontal lines
  for (let i = 0; i < NUM_LINES; i++) {
    let w = random(width * 0.25, width * 0.7);
    let obj = {
      x: random(-w, width),
      // spread more vertically (5% - 95%) so lines take up more space
      y: random(height * 0.05, height * 0.95),
      w: w,
      speed: random(0.25, 1.2) * (random() < 0.5 ? 1 : -1),
      // slightly slimmer max thickness when more lines
      thickness: random(1.5, 5),
      col: color(random(60, 255), random(60, 255), random(60, 255), 220)
    };
    lines.push(obj);
  }

  // initialize vertical-moving ellipses
  for (let i = 0; i < NUM_ELLIPSES; i++) {
    ellipses.push({
      x: map(i, 0, NUM_ELLIPSES - 1, width * 0.05, width * 0.95),
      y: random(-100, height + 100),
      speed: random(0.3, 1.2) * (random() < 0.5 ? 1 : -1),
      baseSize: random(16, 48),
      col: color(random(80, 255), random(80, 255), random(80, 255), 200)
    });
  }

  // initialize undulating vertical lines
  for (let i = 0; i < NUM_VLINES; i++) {
    vlines.push({
      x: map(i, 0, NUM_VLINES - 1, width * 0.08, width * 0.92),
      hue: random(0, 255),
      baseAmp: random(8, 40),
      speed: random(0.01, 0.05)
    });
  }

  // initialize bright horizontal ellipses
  for (let i = 0; i < NUM_HELLIPSES; i++) {
    hellipses.push({
      x: random(-200, width + 200),
      y: map(i, 0, NUM_HELLIPSES - 1, height * 0.1, height * 0.9),
      speed: random(0.6, 2.0) * (random() < 0.5 ? 1 : -1),
      baseSize: random(20, 60),
      col: color(random(180, 255), random(120, 255), random(120, 255), 230)
    });
  }
}

function draw() {
  background(20);

  if (mySong && mySong.isLoaded()) {
    // Simple frequency spectrum visualization (low-opacity so lines remain visible)
    let spectrum = fft.analyze();
    noStroke();
    fill(0, 150, 220, 120);
    for (let i = 0; i < spectrum.length; i++) {
      let x = map(i, 0, spectrum.length, 0, width);
      let h = map(spectrum[i], 0, 255, 0, height);
      rect(x, height - h, width / spectrum.length, h);
    }

    // Indicator text
    fill(255);
    textSize(16);
    textAlign(LEFT, TOP);
    if (playing) {
      text('Playing — click to pause', 10, 10);
    } else {
      text('Stopped — click to play', 10, 10);
    }
  } else {
    fill(255);
    textSize(16);
    textAlign(CENTER, CENTER);
    text('Loading audio...', width / 2, height / 2);
  }

  // draw amplitude-reactive ellipses behind the lines
  drawEllipses();

  // draw bright horizontal ellipses (on top of ellipses, behind lines)
  drawHEllipses();

  // draw sliding horizontal lines on top
  drawLines();

  // draw undulating vertical lines on top
  drawVLines();
}

function mousePressed() {
  // Toggle play/pause on click
  if (!mySong || !mySong.isLoaded()) return;

  if (!playing) {
    mySong.loop();
    playing = true;
  } else {
    mySong.pause();
    playing = false;
  }
}

function drawLines() {
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    stroke(l.col);
    strokeWeight(l.thickness);
    // main segment
    line(l.x, l.y, l.x + l.w, l.y);

    // duplicate for seamless wrap
    if (l.x + l.w > width) {
      line(l.x - width, l.y, l.x + l.w - width, l.y);
    } else if (l.x < 0) {
      line(l.x + width, l.y, l.x + l.w + width, l.y);
    }

    // update position
    l.x += l.speed;
    // wraparound
    if (l.speed > 0 && l.x > width) {
      l.x = -l.w;
    } else if (l.speed < 0 && l.x + l.w < 0) {
      l.x = width;
    }
  }
}

function drawEllipses() {
  // get current amplitude (0..1)
  let level = amp.getLevel();
  // map level to a useful visual scale
  let scale = map(level, 0, 0.3, 0, 2);

  noStroke();
  for (let i = 0; i < ellipses.length; i++) {
    let e = ellipses[i];
    fill(e.col);
    let size = e.baseSize * (1 + scale);
    ellipse(e.x, e.y, size, size * 0.8);

    // vertical motion and wrap
    e.y += e.speed;
    if (e.y > height + 80) e.y = -80;
    if (e.y < -80) e.y = height + 80;
  }
}

function drawVLines() {
  // analyze FFT and get an average energy to drive undulation
  let spectrum = fft.analyze();
  // compute three band energies and average them for a fuller response
  let low = fft.getEnergy('bass');
  let mid = fft.getEnergy('mid');
  let high = fft.getEnergy('treble');
  let energy = (low + mid + high) / 3 / 255; // 0..1

  strokeWeight(2);
  for (let i = 0; i < vlines.length; i++) {
    let v = vlines[i];
    stroke((v.hue + i * 20) % 255, 200, 220);
    noFill();
    beginShape();
    let segments = 24;
    for (let s = 0; s <= segments; s++) {
      let t = s / segments;
      let y = lerp(0, height, t);
      // displacement is a sin wave times baseAmp scaled by energy
      let wave = sin(t * TWO_PI * 3 + frameCount * v.speed) * v.baseAmp * (0.5 + energy * 2);
      vertex(v.x + wave, y);
    }
    endShape();
  }
}

function drawHEllipses() {
  // amplitude level for size modulation
  let level = amp.getLevel();
  let scale = map(level, 0, 0.3, 0, 2);

  noStroke();
  for (let i = 0; i < hellipses.length; i++) {
    let h = hellipses[i];
    fill(h.col);
    let size = h.baseSize * (1 + scale);
    ellipse(h.x, h.y, size, size * 0.7);

    // horizontal motion
    h.x += h.speed;
    // wrap horizontally with margin
    if (h.x > width + 200) h.x = -200;
    if (h.x < -200) h.x = width + 200;
  }
}