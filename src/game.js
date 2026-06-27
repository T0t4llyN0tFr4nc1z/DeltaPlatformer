const canvas = document.getElementById('gameCanvas');
const c = canvas.getContext('2d');

canvas.width = 1024;
canvas.height = 576;

c.fillRect(0, 0, canvas.width, canvas.height);

// Kris
const player = new Fighter({
  position: { x: 150, y: 0 },
  velocity: { x: 0, y: 0 },
  dimensions: { width: 50, height: 150 },
  color: '#00ffff', // Cyan
  offset: { x: 0, y: 0 }
});
player.isActing = false;

// Susie
const susie = new Fighter({
  position: { x: 100, y: 0 },
  velocity: { x: 0, y: 0 },
  dimensions: { width: 50, height: 150 },
  color: 'purple',
  offset: { x: 0, y: 0 }
});

// Ralsei
const ralsei = new Fighter({
  position: { x: 50, y: 0 },
  velocity: { x: 0, y: 0 },
  dimensions: { width: 50, height: 150 },
  color: 'green',
  offset: { x: 0, y: 0 }
});

const dummy = new Fighter({
  position: { x: 800, y: 0 },
  velocity: { x: 0, y: 0 },
  dimensions: { width: 50, height: 150 },
  color: '#e74c3c',
  offset: { x: -50, y: 0 }
});

const keys = {
  ArrowLeft: { pressed: false },
  ArrowRight: { pressed: false }
};

const zones = {
  1: {
    platforms: [
      new Platform({ position: { x: 300, y: 400 }, dimensions: { width: 150, height: 20 } }),
      new Platform({ position: { x: 550, y: 300 }, dimensions: { width: 150, height: 20 } }),
      new Platform({ position: { x: 800, y: 200 }, dimensions: { width: 150, height: 20 } })
    ],
    interactables: [
      new Interactable({ 
        position: { x: 350, y: 320 }, 
        dimensions: { width: 60, height: 80 }, 
        color: '#8B4513', // Wardrobe
        targetColor: '#00ffff' // Cyan for Kris
      }),
      new Interactable({ 
        position: { x: 600, y: 220 }, 
        dimensions: { width: 80, height: 80 }, 
        color: '#555555', // Block
        targetColor: 'purple' // Purple for Susie
      }),
      new Interactable({ 
        position: { x: 860, y: 100 }, 
        dimensions: { width: 30, height: 30 }, 
        color: '#d35400', // Hang point
        targetColor: 'green' // Green for Ralsei
      })
    ],
    dummySpawn: false,
    krisOutline: null
  },
  2: {
    platforms: [],
    interactables: [],
    dummySpawn: true,
    krisOutline: 'red'
  }
};

let currentZone = 1;
let isFading = false;
let fadeAlpha = 0;
let fadeDirection = 0;
let actOverlayAlpha = 0;
let selectedTargetIndex = 0;
let projectiles = [];

const soul = new Soul();

function rectangularCollision({ rectangle1, rectangle2 }) {
  return (
    rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x &&
    rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width &&
    rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y &&
    rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
  );
}

function animate() {
  window.requestAnimationFrame(animate);
  c.fillStyle = '#2c3e50';
  c.fillRect(0, 0, canvas.width, canvas.height);

  // Draw ground
  c.fillStyle = '#95a5a6';
  c.fillRect(0, canvas.height - 96, canvas.width, 96);

  const zone = zones[currentZone];

  zone.platforms.forEach(platform => platform.draw(c));

  // --- ACTING OVERLAY ---
  if (player.isActing) {
    if (actOverlayAlpha < 0.6) actOverlayAlpha += 0.05;
  } else {
    if (actOverlayAlpha > 0) actOverlayAlpha -= 0.05;
  }
  
  if (actOverlayAlpha > 0) {
    c.fillStyle = `rgba(0, 0, 0, ${Math.min(0.6, Math.max(0, actOverlayAlpha))})`;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  // -----------------------

  // Draw Interactables AFTER overlay so they are bright
  if (zone.interactables) {
    // filter out destroyed ones
    zone.interactables = zone.interactables.filter(i => i.active);
    
    // clamp selection index just in case one gets destroyed
    if (selectedTargetIndex >= zone.interactables.length) {
       selectedTargetIndex = 0;
    }
    
    zone.interactables.forEach((interactable, index) => {
      interactable.draw(c, player.isActing, index === selectedTargetIndex);
    });
  }

  // Draw the moving SOUL
  soul.update(c, player.isActing, zone.interactables ? zone.interactables[selectedTargetIndex] : null);

  if (!isFading && !player.isActing) {
    // Susie's target block moving logic
    if (zone.interactables) {
        const susieBlock = zone.interactables.find(i => i.targetColor === 'purple');
        if (susieBlock && susieBlock.active) {
            // Move up and down smoothly
            susieBlock.position.y = 220 + Math.sin(Date.now() / 400) * 150;
        }
    }

    // Susie AI (Follow Kris)
    susie.velocity.x = 0;
    if (player.position.x > susie.position.x + 70) {
      susie.velocity.x = 5;
    } else if (player.position.x < susie.position.x - 70) {
      susie.velocity.x = -5;
    }
    
    if (player.position.y < susie.position.y - 10 && susie.velocity.y === 0) {
      susie.velocity.y = -20;
    }

    // Ralsei AI (Follow Susie)
    ralsei.velocity.x = 0;
    if (susie.position.x > ralsei.position.x + 70) {
      ralsei.velocity.x = 5;
    } else if (susie.position.x < ralsei.position.x - 70) {
      ralsei.velocity.x = -5;
    }
    
    if (susie.position.y < ralsei.position.y - 10 && ralsei.velocity.y === 0) {
      ralsei.velocity.y = -20;
    }

    player.velocity.x = 0;

    // Player movement
    if (keys.ArrowLeft.pressed && player.lastKey === 'ArrowLeft') {
      player.velocity.x = -5;
      player.attackBox.offset.x = -50;
    } else if (keys.ArrowRight.pressed && player.lastKey === 'ArrowRight') {
      player.velocity.x = 5;
      player.attackBox.offset.x = 0; 
    }
  } else if (isFading) {
     // Freeze player controls during fade
     player.velocity.x = 0;
     susie.velocity.x = 0;
     ralsei.velocity.x = 0;
  }

  // Draw followers first so they are behind Kris
  if (player.isActing) {
    // Draw without updating physics (freezes time completely)
    ralsei.draw(c);
    susie.draw(c);
    player.draw(c);
    projectiles.forEach(p => p.draw(c)); 
  } else {
    // Update physics and draw
    ralsei.update(c, canvas.height, zone.platforms);
    susie.update(c, canvas.height, zone.platforms);
    player.update(c, canvas.height, zone.platforms);
    projectiles.forEach(p => p.update(c));
  }
  
  // Cleanup destroyed projectiles
  projectiles = projectiles.filter(p => p.active);
  
  if (zone.dummySpawn) {
    if (!player.isActing) {
      // Dummy jumps occasionally
      if (Math.random() < 0.01 && dummy.velocity.y === 0 && !isFading) {
          dummy.velocity.y = -20;
      }
      
      // Dummy looks at player
      if (dummy.position.x > player.position.x) {
        dummy.attackBox.offset.x = -50;
      } else {
        dummy.attackBox.offset.x = 0;
      }

      dummy.update(c, canvas.height, zone.platforms);

      // Collision detection
      if (
        rectangularCollision({ rectangle1: player, rectangle2: dummy }) &&
        player.isAttacking && !isFading
      ) {
        player.isAttacking = false;
      }
    } else {
      dummy.draw(c);
    }
  }

  // Zone 1 to Zone 2 Transition
  if (currentZone === 1 && player.position.x > canvas.width && !isFading) {
    isFading = true;
    fadeDirection = 1;
  }

  // Border constraints for player
  if (player.position.x < 0) player.position.x = 0;
  if (currentZone === 2 && player.position.x + player.width > canvas.width) {
    player.position.x = canvas.width - player.width;
  }

  // Fade effect
  if (isFading) {
    fadeAlpha += 0.02 * fadeDirection;
    
    if (fadeAlpha >= 1) {
      fadeAlpha = 1;
      fadeDirection = -1; // Switch to fade out
      
      currentZone = 2;
      player.outline = zones[2].krisOutline;
      
      // Move party to left side
      player.position.x = 50;
      susie.position.x = -20;
      ralsei.position.x = -90;
    }

    if (fadeAlpha <= 0 && fadeDirection === -1) {
      fadeAlpha = 0;
      isFading = false;
    }
  }

  // Draw fade overlay
  if (fadeAlpha > 0) {
    c.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, fadeAlpha))})`;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
}

animate();

window.addEventListener('keydown', (event) => {
  if (isFading) return; // Disable input during fade

  const interactables = zones[currentZone].interactables || [];

  switch (event.key) {
    case 'ArrowRight':
      if (player.isActing && interactables.length > 0) {
        selectedTargetIndex = (selectedTargetIndex + 1) % interactables.length;
      } else if (!player.isActing) {
        keys.ArrowRight.pressed = true;
        player.lastKey = 'ArrowRight';
      }
      break;
    case 'ArrowLeft':
      if (player.isActing && interactables.length > 0) {
        selectedTargetIndex = (selectedTargetIndex - 1 + interactables.length) % interactables.length;
      } else if (!player.isActing) {
        keys.ArrowLeft.pressed = true;
        player.lastKey = 'ArrowLeft';
      }
      break;
    case 'ArrowUp':
      if (player.velocity.y === 0 && !player.isActing) player.velocity.y = -20;
      break;
    case 'z':
    case 'Z':
      if (player.isActing) {
         // Fire action if selected
         if (interactables.length > 0) {
            const selected = interactables[selectedTargetIndex];
            if (selected && selected.active && selected.targetColor === 'purple') {
                projectiles.push(new Projectile(
                    susie.position.x + susie.width/2,
                    susie.position.y + susie.height/2,
                    selected,
                    'Deltarune_-_Sprite_-_Rude_Buster.webp'
                ));
            }
         }
         player.isActing = false; // Unfreeze time after acting
      } else {
         player.attack();
      }
      break;
    case 'c':
    case 'C':
      if (!player.isActing) {
        player.isActing = true;
        selectedTargetIndex = 0; // Reset selection
      }
      break;
  }
});

window.addEventListener('keyup', (event) => {
  switch (event.key) {
    case 'ArrowRight':
      keys.ArrowRight.pressed = false;
      break;
    case 'ArrowLeft':
      keys.ArrowLeft.pressed = false;
      break;
    case 'c':
    case 'C':
      player.isActing = false;
      break;
  }
});
