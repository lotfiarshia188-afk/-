export const GAME_ASSETS = {
  titleBg: '/src/assets/images/title_bg_1797702763435.jpg',
  stagePersepolis: '/src/assets/images/stage_persepolis_1797702763111.jpg',
  stageCourtyard: '/src/assets/images/stage_courtyard_1797702763795.jpg',
  stageLibrary: '/src/assets/images/stage_library_1797702763673.jpg',
  stageNaqsh: '/src/assets/images/stage_naqsh_1797702765540.jpg',
  portraitKenji: '/src/assets/images/portrait_kenji_1797702764723.jpg',
  portraitPersianSheet: '/src/assets/images/portrait_persian_sheet_1797704171426.jpg',
  kenjiSpriteSheet: '/src/assets/images/kenji_sprite_sheet_1797704169770.jpg',
  kenjiActionSheet2: '/src/assets/images/kenji_action_sheet_2_1797705227874.jpg',
  kenjiStealthAnimSheet: '/src/assets/images/kenji_stealth_anim_sheet_1797710773402.jpg',
  persianAlliesSheet: '/src/assets/images/persian_allies_sheet_1797710773227.jpg',
  enemySpriteSheet: '/src/assets/images/enemy_sprite_sheet_1797704171710.jpg',
  enemyScoutAnimSheet: '/src/assets/images/enemy_scout_anim_sheet_1797705228600.jpg',
  enemyWardenArcherAnim: '/src/assets/images/enemy_warden_archer_anim_1797705228586.jpg',
  enemyBossAnimSheet: '/src/assets/images/enemy_boss_anim_sheet_1797705229952.jpg',
  propsPersianSheet: '/src/assets/images/props_persian_sheet_1797704172453.jpg',
  itemsPersianSheet: '/src/assets/images/items_persian_sheet_1797704173523.jpg',
  persianStageExtrasSheet: '/src/assets/images/persian_stage_extras_sheet_1797705231120.jpg',
  dialogueFrameOrnate: '/src/assets/images/dialogue_frame_ornate_1797704171756.jpg',
  persianMenuFrameOrnate: '/src/assets/images/persian_menu_frame_ornate_1797705231596.jpg',
} as const;

export type BackdropKey = 'persepolis' | 'courtyard' | 'library' | 'naqsh';

export function getBackdropUrl(key: BackdropKey): string {
  switch (key) {
    case 'persepolis':
      return GAME_ASSETS.stagePersepolis;
    case 'courtyard':
      return GAME_ASSETS.stageCourtyard;
    case 'library':
      return GAME_ASSETS.stageLibrary;
    case 'naqsh':
      return GAME_ASSETS.stageNaqsh;
  }
}

export function getBackdropFallbackGradient(key: BackdropKey): string {
  switch (key) {
    case 'persepolis':
      return 'linear-gradient(180deg, #5d87a8 0%, #c8a878 52%, #7d5b3a 100%)';
    case 'courtyard':
      return 'linear-gradient(180deg, #10203a 0%, #1d4152 58%, #2a3330 100%)';
    case 'library':
      return 'linear-gradient(180deg, #0d1828 0%, #183642 54%, #261d17 100%)';
    case 'naqsh':
      return 'linear-gradient(180deg, #2d1e3b 0%, #994933 48%, #3c261c 100%)';
  }
}
