// Mouse & Keyboard Input Controls for LOOM OF FATES.
// Supports click-card -> click-enemy (or auto-target AoE/Self), 1-5 select/play, Enter end turn, Esc cancel, M mute.

import { CANVAS_H, CANVAS_W } from './renderer.js';

export function attachInputControls(canvas, state, actions) {
  function toCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  function findHit(x, y) {
    const boxes = state.hitboxes || [];
    // Search top-to-bottom (reverse draw order)
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  function onPointerMove(evt) {
    const { x, y } = toCanvasCoords(evt);
    state.ui.mouseX = x;
    state.ui.mouseY = y;
    state.ui.hoverId = null;
    state.ui.hoverCardIndex = null;
    state.ui.hoverEnemyUid = null;
    state.ui.hoverRoomId = null;
    state.ui.hoverRewardIndex = null;
    state.ui.hoverRelic = null;
    state.ui.hoverShopCard = null;
    state.ui.hoverEventChoice = null;
    state.ui.hoverUpgradeUid = null;

    const hit = findHit(x, y);
    if (!hit) {
      canvas.style.cursor = 'default';
      return;
    }

    canvas.style.cursor = 'pointer';
    state.ui.hoverId = hit.id;
    if (hit.id === 'hand_card') state.ui.hoverCardIndex = hit.data.index;
    else if (hit.id === 'enemy') state.ui.hoverEnemyUid = hit.data.uid;
    else if (hit.id === 'map_room') state.ui.hoverRoomId = hit.data.id;
    else if (hit.id === 'reward_card') state.ui.hoverRewardIndex = hit.data.index;
    else if (hit.id === 'relic') state.ui.hoverRelic = hit.data.id;
    else if (hit.id === 'shop_buy_card') state.ui.hoverShopCard = hit.data;
    else if (hit.id === 'event_choice') state.ui.hoverEventChoice = hit.data;
    else if (hit.id === 'upgrade_card') state.ui.hoverUpgradeUid = hit.data.uid;
  }

  function onClick(evt) {
    const { x, y } = toCanvasCoords(evt);
    const hit = findHit(x, y);

    if (state.ui.modal) {
      if (!hit || hit.id === 'close_modal') {
        state.ui.modal = null;
        actions.playClick();
      }
      return;
    }

    if (!hit) {
      state.ui.selectedCardIndex = null;
      return;
    }

    switch (hit.id) {
      case 'start_run':
        actions.startNewRun();
        break;
      case 'to_title':
        actions.goToTitle();
        break;
      case 'open_help':
        state.ui.modal = 'help';
        actions.playClick();
        break;
      case 'open_deck':
        state.ui.modal = 'deck';
        actions.playClick();
        break;
      case 'toggle_mute':
        actions.toggleMute();
        break;
      case 'hand_card':
        actions.selectOrPlayCard(hit.data.index);
        break;
      case 'enemy':
        actions.clickEnemy(hit.data.uid);
        break;
      case 'end_turn':
        actions.endTurn();
        break;
      case 'map_room':
        actions.enterRoom(hit.data.id);
        break;
      case 'reward_card':
        actions.draftRewardCard(hit.data.index);
        break;
      case 'reward_skip':
        actions.skipReward();
        break;
      case 'rest_heal':
        actions.restHeal();
        break;
      case 'rest_upgrade_pick':
        actions.restChooseUpgrade();
        break;
      case 'upgrade_card':
        actions.restUpgradeCard(hit.data.uid);
        break;
      case 'rest_done':
        actions.returnToMap();
        break;
      case 'shop_buy_card':
        actions.shopBuyCard(hit.data);
        break;
      case 'shop_buy_relic':
        actions.shopBuyRelic(hit.data);
        break;
      case 'shop_remove':
        actions.shopRemoveCard();
        break;
      case 'shop_leave':
        actions.returnToMap();
        break;
      case 'event_choice':
        actions.chooseEvent(hit.data);
        break;
      case 'event_done':
        actions.returnToMap();
        break;
      default:
        break;
    }
  }

  function onKeyDown(evt) {
    const key = evt.key;
    if (key === 'm' || key === 'M') {
      actions.toggleMute();
      return;
    }
    if (key === 'Escape') {
      if (state.ui.modal) {
        state.ui.modal = null;
        actions.playClick();
      } else if (state.ui.selectedCardIndex !== null) {
        state.ui.selectedCardIndex = null;
        actions.playClick();
      }
      return;
    }
    if (state.ui.modal) return;

    if (state.screen === 'combat') {
      if (key >= '1' && key <= '5') {
        const idx = Number(key) - 1;
        actions.selectOrPlayCard(idx);
      } else if (key === 'Enter') {
        if (state.ui.selectedCardIndex !== null) {
          actions.playSelectedOnDefaultTarget();
        } else {
          actions.endTurn();
        }
      } else if (key === 'Tab') {
        evt.preventDefault();
        actions.cycleTargetEnemy();
      }
    } else if (state.screen === 'reward') {
      if (key >= '1' && key <= '3') {
        actions.draftRewardCard(Number(key) - 1);
      } else if (key === 'Enter') {
        actions.skipReward();
      }
    } else if (state.screen === 'start' && key === 'Enter') {
      actions.startNewRun();
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKeyDown);
  };
}
