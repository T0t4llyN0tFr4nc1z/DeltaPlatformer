const gravity = 0.7;

class Sprite {
  constructor({ position, dimensions, color = 'red' }) {
    this.position = position;
    this.width = dimensions.width;
    this.height = dimensions.height;
    this.color = color;
  }

  draw(c) {
    c.fillStyle = this.color;
    c.fillRect(this.position.x, this.position.y, this.width, this.height);
  }

  update(c) {
    this.draw(c);
  }
}

class Fighter extends Sprite {
  constructor({ position, velocity, dimensions, color = 'red', offset = {x: 0, y: 0}, outline = null }) {
    super({ position, dimensions, color });
    this.velocity = velocity;
    this.lastKey = null;
    this.attackBox = {
      position: {
        x: this.position.x,
        y: this.position.y
      },
      offset: offset,
      width: 100,
      height: 50
    };
    this.isAttacking = false;
    this.health = 100;
    this.outline = outline;
  }

  draw(c) {
    // Outline
    if (this.outline) {
      c.lineWidth = 4;
      c.strokeStyle = this.outline;
      c.strokeRect(this.position.x - 2, this.position.y - 2, this.width + 4, this.height + 4);
    }
    // Draw the fighter body
    c.fillStyle = this.color;
    c.fillRect(this.position.x, this.position.y, this.width, this.height);

    // Draw the attack box if attacking
    if (this.isAttacking) {
      c.fillStyle = 'white';
      c.fillRect(this.attackBox.position.x, this.attackBox.position.y, this.attackBox.width, this.attackBox.height);
    }
  }

  update(c, canvasHeight, platforms = []) {
    this.draw(c);
    
    // Update attack box position
    this.attackBox.position.x = this.position.x + this.attackBox.offset.x;
    this.attackBox.position.y = this.position.y + this.attackBox.offset.y;

    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;

    // Platform Collision
    let onGround = false;
    for (let i = 0; i < platforms.length; i++) {
      const platform = platforms[i];
      if (
        this.position.y + this.height <= platform.position.y &&
        this.position.y + this.height + this.velocity.y >= platform.position.y &&
        this.position.x + this.width >= platform.position.x &&
        this.position.x <= platform.position.x + platform.width
      ) {
        this.velocity.y = 0;
        this.position.y = platform.position.y - this.height;
        onGround = true;
      }
    }

    if (!onGround) {
      if (this.position.y + this.height + this.velocity.y >= canvasHeight - 96) {
        this.velocity.y = 0;
        this.position.y = canvasHeight - 96 - this.height;
      } else {
        this.velocity.y += gravity;
      }
    }
  }

  attack() {
    this.isAttacking = true;
    setTimeout(() => {
      this.isAttacking = false;
    }, 100);
  }
}

class Platform {
  constructor({ position, dimensions, color = '#7f8c8d' }) {
    this.position = position;
    this.width = dimensions.width;
    this.height = dimensions.height;
    this.color = color;
  }
  draw(c) {
    c.fillStyle = this.color;
    c.fillRect(this.position.x, this.position.y, this.width, this.height);
  }
}

class Interactable {
  constructor({ position, dimensions, color = 'gray', targetColor = '#00ffff' }) {
    this.position = position;
    this.width = dimensions.width;
    this.height = dimensions.height;
    this.color = color;
    this.targetColor = targetColor;
    this.spinAngle = 0;
    this.animFactor = 0;
    this.active = true;
  }
  
  draw(c, isActing, isSelected = false) {
    if (!this.active) return;
    
    // Draw the object itself
    c.fillStyle = this.color;
    c.fillRect(this.position.x, this.position.y, this.width, this.height);
    
    // Draw target icon if acting
    if (isActing) {
      if (isSelected) {
        this.animFactor += (1 - this.animFactor) * 0.2; // Ease towards 1
      } else {
        this.animFactor += (0 - this.animFactor) * 0.2; // Ease towards 0
        this.spinAngle += 0.03;
      }
      
      c.save();
      c.translate(this.position.x + this.width / 2, this.position.y + this.height / 2);
      
      const angle = (this.spinAngle + Math.PI / 4) * (1 - this.animFactor);
      c.rotate(angle);
      
      c.strokeStyle = this.targetColor;
      c.fillStyle = this.targetColor;
      c.lineWidth = 3;
      
      const size = 30 + (65 - 30) * this.animFactor;
      const half = size / 2;

      // The square outline
      c.strokeRect(-half, -half, size, size);
      
      // Unselected graphics (Dot)
      if (this.animFactor < 0.99) {
        c.globalAlpha = 1 - this.animFactor;
        c.beginPath();
        c.arc(0, 0, size / 6, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1.0;
      }
      
      // Selected graphics (Lines only, SOUL is drawn separately)
      if (this.animFactor > 0.01) {
        c.globalAlpha = this.animFactor;
        
        // Outward lines
        const lineLen = 10;
        c.beginPath();
        c.moveTo(0, -half); c.lineTo(0, -half - lineLen); // Top
        c.moveTo(0, half); c.lineTo(0, half + lineLen); // Bottom
        c.moveTo(-half, 0); c.lineTo(-half - lineLen, 0); // Left
        c.moveTo(half, 0); c.lineTo(half + lineLen, 0); // Right
        c.stroke();
        
        c.globalAlpha = 1.0;
      }
      
      c.restore();
    }
  }
}

class Soul {
  constructor() {
    this.position = { x: 0, y: 0 };
    this.targetPosition = { x: 0, y: 0 };
    this.width = 24;
    this.height = 24;
    this.image = new Image();
    this.image.src = 'Undertale_red_soul.svg.png'; // Path relative to index.html
    this.alpha = 0;
    this.initialized = false;
  }
  
  update(c, isActing, selectedInteractable) {
    if (isActing && selectedInteractable && selectedInteractable.active) {
      this.targetPosition.x = selectedInteractable.position.x + selectedInteractable.width / 2;
      this.targetPosition.y = selectedInteractable.position.y + selectedInteractable.height / 2;
      
      if (!this.initialized) {
          this.position.x = this.targetPosition.x;
          this.position.y = this.targetPosition.y;
          this.initialized = true;
      }
      
      // Smoothly interpolate position between targets
      this.position.x += (this.targetPosition.x - this.position.x) * 0.2;
      this.position.y += (this.targetPosition.y - this.position.y) * 0.2;
      
      this.alpha += (1 - this.alpha) * 0.2;
    } else {
       this.alpha += (0 - this.alpha) * 0.2;
       if (this.alpha < 0.05) this.initialized = false; // Reset so it snaps next time
    }
    
    if (this.alpha > 0.01) {
      c.save();
      c.globalAlpha = this.alpha;
      c.drawImage(
        this.image, 
        this.position.x - this.width / 2, 
        this.position.y - this.height / 2, 
        this.width, 
        this.height
      );
      c.restore();
    }
  }
}

class Projectile {
  constructor(x, y, target, imageSrc) {
    this.position = { x, y };
    this.target = target;
    this.speed = 8; // Slower speed so homing is more visible
    this.image = new Image();
    this.image.src = imageSrc;
    this.active = true;
    this.width = 120; // Bigger!
    this.height = 120;
    this.history = [];
    this.angle = 0;
    this.frameCount = 0;
  }
  
  draw(c) {
     if (!this.active) return;
     
     // Draw afterimages from oldest to newest so they layer correctly
     for (let i = this.history.length - 1; i >= 0; i--) {
       const state = this.history[i];
       const ratio = i / this.history.length; // 0 is newest, 1 is oldest
       const scale = 1 - (ratio * 0.6); // Scale down to 40% size
       const brightness = 100 - (ratio * 60); // Darken down to 40% brightness
       
       c.save();
       c.globalAlpha = 1.0; // Solid, no transparency!
       c.filter = `brightness(${brightness}%) hue-rotate(${ratio * 40}deg)`; 
       c.translate(state.x, state.y);
       c.rotate(state.angle);
       c.drawImage(this.image, -(this.width * scale)/2, -(this.height * scale)/2, this.width * scale, this.height * scale);
       c.restore();
     }
     
     // Draw main projectile
     c.save();
     c.translate(this.position.x, this.position.y);
     c.rotate(this.angle);
     c.drawImage(this.image, -this.width/2, -this.height/2, this.width, this.height);
     c.restore();
  }

  update(c) {
     if (!this.active) return;
     
     if (!this.target.active) {
         this.active = false;
         return;
     }

     const dx = (this.target.position.x + this.target.width/2) - this.position.x;
     const dy = (this.target.position.y + this.target.height/2) - this.position.y;
     const dist = Math.sqrt(dx*dx + dy*dy);
     
     this.angle = Math.atan2(dy, dx);
     
     this.frameCount++;
     // Save history every 4 frames for wider separation
     if (this.frameCount % 4 === 0) {
         this.history.unshift({ x: this.position.x, y: this.position.y, angle: this.angle });
         if (this.history.length > 6) { 
             this.history.pop();
         }
     }
     
     if (dist < this.speed) {
        this.active = false;
        this.target.active = false; // hit and destroy!
     } else {
        this.position.x += (dx / dist) * this.speed;
        this.position.y += (dy / dist) * this.speed;
     }
     
     this.draw(c);
  }
}
