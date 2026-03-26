/**
 * 精灵加载器 - 加载单独的精灵图片替代精灵图集
 */

var SpriteLoader = {
    // 所有精灵名称列表（文件名格式，使用下划线）
    spriteNames: [
        'background_main', 'background_plants_level_select', 'background_plants_main_menu',
        'block_x1', 'block_x2', 'block_x3',
        'cat_1_bg', 'cat_1_ears', 'cat_1_face_0001', 'cat_1_face_0002', 'cat_1_face_0003',
        'cat_1_face_0004', 'cat_1_face_0005', 'cat_1_face_0006', 'cat_1_face_0007', 'cat_1_face_0008',
        'cat_1_face_0009', 'cat_1_face_0010', 'cat_1_face_0011', 'cat_1_face_0012', 'cat_1_face_0013',
        'cat_1_face_0014', 'cat_1_face_0015', 'cat_1_face_0016', 'cat_1_face_0017', 'cat_1_face_0018',
        'cat_1_face_0019', 'cat_1_face_0020', 'cat_1_face_0021', 'cat_1_face_0022', 'cat_1_face_0023',
        'cat_1_face_0024', 'cat_1_face_0025', 'cat_1_face_0026', 'cat_1_face_0027', 'cat_1_face_0028',
        'cat_1_face_0029', 'cat_1_face_0030', 'cat_1_face_0031', 'cat_1_face_0032', 'cat_1_face_0033',
        'cat_1_face_0034', 'cat_1_face_0035', 'cat_1_face_0036', 'cat_1_face_0037', 'cat_1_face_0038',
        'cat_1_face_0039', 'cat_1_face_0040', 'cat_1_face_0041', 'cat_1_face_0042', 'cat_1_face_0043',
        'cat_1_face_0044', 'cat_1_face_0045', 'cat_1_face_0046', 'cat_1_face_0047', 'cat_1_face_0048',
        'cat_1_face_0049', 'cat_1_face_0050', 'cat_1_face_0051', 'cat_1_face_0052', 'cat_1_face_0053',
        'cat_1_face_0054', 'cat_1_face_0055', 'cat_1_face_0056', 'cat_1_face_0057', 'cat_1_face_0058',
        'cat_1_face_0059', 'cat_1_face_0060', 'cat_1_face_0061', 'cat_1_face_0062', 'cat_1_face_0063',
        'cat_1_face_0064', 'cat_1_face_0065', 'cat_1_face_0066', 'cat_1_face_0067', 'cat_1_face_0068',
        'cat_1_face_0069', 'cat_1_face_0070', 'cat_1_face_0071', 'cat_1_face_0072', 'cat_1_face_0073',
        'cat_1_face_0074', 'cat_1_face_0075', 'cat_1_face_0076', 'cat_1_face_0077', 'cat_1_face_0078',
        'cat_1_face_0079', 'cat_1_face_0080', 'cat_1_face_0081', 'cat_1_face_0082', 'cat_1_face_0083',
        'cat_1_face_0084', 'cat_1_face_0085', 'cat_1_face_0086', 'cat_1_face_0087', 'cat_1_face_0088',
        'cat_1_face_0089', 'cat_1_face_0090', 'cat_1_face_0091', 'cat_1_face_0092', 'cat_1_face_0093',
        'cat_1_face_0094', 'cat_1_face_0095', 'cat_1_face_0096', 'cat_1_face_0097', 'cat_1_face_0098',
        'cat_1_face_0099', 'cat_1_face_0100', 'cat_1_face_0101', 'cat_1_face_0102', 'cat_1_face_0103',
        'cat_1_joint', 'cat_1_paw_left', 'cat_1_paw_right', 'cat_1_tummy_circle', 'cat_1_tummy_rect',
        'cat_back', 'cat_back_marker', 'cat_bg', 'cat_bg_body', 'cat_bg_cheek', 'cat_bg_eye_close',
        'cat_bg_eye_open', 'cat_bg_mouth_1', 'cat_bg_mouth_2', 'cat_bg_nose', 'cat_bg_paw_1',
        'cat_bg_paw_2', 'cat_bg_paw_3', 'cat_bg_paw_4', 'cat_bg_tummy', 'cat_bg_zZz',
        'cat_body', 'cat_face_normal', 'cat_head', 'cat_joint',
        'cat_white_ears_0001', 'cat_white_ears_0002', 'cat_white_ears_0003', 'cat_white_ears_0004', 'cat_white_ears_0005',
        'cat_white_tummy', 'cell_border', 'dot',
        'dust_0001', 'dust_0002', 'dust_0003', 'dust_0004', 'dust_0005',
        'dust_0006', 'dust_0007', 'dust_0008', 'dust_0009', 'dust_0010', 'dust_0011',
        'editor_button_item_bg', 'editor_button_item_bg_selected', 'editor_button_item_exit',
        'editor_button_item_export', 'editor_button_item_import', 'editor_button_item_play', 'editor_button_item_restart',
        'field_arc', 'fish',
        'fish_disappear_0001', 'fish_disappear_0002', 'fish_disappear_0003', 'fish_disappear_0004', 'fish_disappear_0005',
        'fish_disappear_0006', 'fish_disappear_0007', 'fish_disappear_0008', 'fish_disappear_0009', 'fish_disappear_0010',
        'fish_disappear_0011', 'fish_disappear_0012', 'fish_disappear_0013', 'fish_disappear_0014', 'fish_disappear_0015',
        'fish_disappear_0016', 'fish_disappear_0017', 'fish_disappear_0018', 'fish_disappear_0019', 'fish_disappear_0020',
        'fish_disappear_0021',
        'gui_button_arrow', 'gui_button_arrow_left', 'gui_button_audio_off', 'gui_button_audio_off_large',
        'gui_button_audio_on', 'gui_button_audio_on_large', 'gui_button_back', 'gui_button_credits',
        'gui_button_level_num_bg_lock', 'gui_button_level_num_bg_normal', 'gui_button_level_num_star',
        'gui_button_level_select', 'gui_button_more_games', 'gui_button_pause', 'gui_button_play',
        'gui_button_play_medium', 'gui_button_replay', 'gui_button_replay_large', 'gui_button_undo',
        'gui_level_complete_star',
        'gui_numbers_button_level_num_number_0001', 'gui_numbers_button_level_num_number_0002',
        'gui_numbers_button_level_num_number_0003', 'gui_numbers_button_level_num_number_0004',
        'gui_numbers_button_level_num_number_0005', 'gui_numbers_button_level_num_number_0006',
        'gui_numbers_button_level_num_number_0007', 'gui_numbers_button_level_num_number_0008',
        'gui_numbers_button_level_num_number_0009', 'gui_numbers_button_level_num_number_0010',
        'gui_panel_credits', 'gui_screen_over',
        'gui_small_stars_explosion_frame_0001', 'gui_small_stars_explosion_frame_0002',
        'gui_small_stars_explosion_frame_0003', 'gui_small_stars_explosion_frame_0004',
        'gui_small_stars_explosion_frame_0005', 'gui_small_stars_explosion_frame_0006',
        'gui_small_stars_explosion_frame_0007', 'gui_small_stars_explosion_frame_0008',
        'gui_small_stars_explosion_frame_0009', 'gui_small_stars_explosion_frame_0010',
        'gui_small_stars_explosion_frame_0011', 'gui_small_stars_explosion_frame_0012',
        'gui_small_stars_explosion_frame_0013',
        'gui_steps_star',
        'gui_steps_star_explosion_frame_0001', 'gui_steps_star_explosion_frame_0002',
        'gui_steps_star_explosion_frame_0003', 'gui_steps_star_explosion_frame_0004',
        'gui_steps_star_explosion_frame_0005', 'gui_steps_star_explosion_frame_0006',
        'gui_steps_star_explosion_frame_0007', 'gui_steps_star_explosion_frame_0008',
        'gui_water_bg',
        'hand_swipe_tail_0001', 'hand_swipe_tail_0002', 'hand_swipe_tail_0003', 'hand_swipe_tail_0004',
        'hand_swipe_tail_0005', 'hand_swipe_tail_0006', 'hand_swipe_tail_0007', 'hand_swipe_tail_0008',
        'hand_swipe_tail_0009', 'hand_swipe_tail_0010', 'hand_swipe_tail_0011', 'hand_swipe_tail_0012',
        'hand_swipe_tail_0013', 'hand_swipe_tail_0014', 'hand_swipe_tail_0015',
        'plants_back_h_1', 'plants_back_h_2', 'plants_back_h_3', 'plants_back_h_4',
        'plants_back_h_5', 'plants_back_h_6', 'plants_back_h_7',
        'plants_back_v_1', 'plants_back_v_2', 'plants_back_v_3', 'plants_back_v_4',
        'plants_back_v_5', 'plants_back_v_6', 'plants_back_v_11',
        'plants_normal_h_1', 'plants_normal_h_2', 'plants_normal_h_3', 'plants_normal_h_4',
        'plants_normal_h_5', 'plants_normal_h_6', 'plants_normal_h_7',
        'plants_normal_v_1', 'plants_normal_v_2', 'plants_normal_v_3', 'plants_normal_v_4',
        'plants_normal_v_5', 'plants_normal_v_6',
        'spike', 'stairs_light', 'stairs_section', 'tile_wall_1', 'tile_wall_bg',
        'tutorial_arrow_down', 'tutorial_arrow_left', 'tutorial_arrow_line', 'tutorial_arrow_right', 'tutorial_arrow_up',
        'tutorial_hand_0001', 'tutorial_hand_0002', 'tutorial_hand_0003', 'tutorial_hand_0004', 'tutorial_hand_0005',
        'tutorial_hand_0006', 'tutorial_hand_0007', 'tutorial_hand_0008', 'tutorial_hand_0009', 'tutorial_hand_0010',
        'tutorial_hand_0011', 'tutorial_hand_0012', 'tutorial_hand_0013', 'tutorial_hand_0014', 'tutorial_hand_0015',
        'tutorial_hand_0016', 'tutorial_hand_0017', 'tutorial_hand_0018', 'tutorial_hand_0019', 'tutorial_hand_0020',
        'tutorial_hand_tail',
        'wall_back_wall_0000', 'wall_back_wall_0001', 'wall_back_wall_0010', 'wall_back_wall_0011',
        'wall_back_wall_0100', 'wall_back_wall_0110', 'wall_back_wall_1000', 'wall_back_wall_1001',
        'wall_back_wall_1100', 'wall_back_wall_1111',
        'wall_normal_wall_0001', 'wall_normal_wall_0002', 'wall_normal_wall_0003', 'wall_normal_wall_0004',
        'wall_normal_wall_0005', 'wall_normal_wall_0006', 'wall_normal_wall_0007', 'wall_normal_wall_0008',
        'wall_normal_wall_0009', 'wall_normal_wall_0010', 'wall_normal_wall_0011', 'wall_normal_wall_0012',
        'wall_normal_wall_0013', 'wall_normal_wall_0014', 'wall_normal_wall_0015', 'wall_normal_wall_0016',
        'wall_water'
    ],

    /**
     * 将帧名（atlas 中的名称）转换为图片 key
     * 例如: 'cat_1/bg' -> 'cat_1_bg'
     *       'gui/button_play' -> 'gui_button_play'
     */
    frameToKey: function(frameName) {
        if (!frameName) return null;
        return frameName.replace(/\//g, '_');
    },

    /**
     * 加载所有单独的精灵图片
     */
    loadAll: function(game) {
        for (var i = 0; i < this.spriteNames.length; i++) {
            var name = this.spriteNames[i];
            game.load.image(name, 'assets/sprites/' + name + '.png');
        }
        console.log('SpriteLoader: 加载 ' + this.spriteNames.length + ' 个精灵图片');
    },

    /**
     * 创建精灵 - 兼容旧的 atlas 调用方式
     * @param {number} x - X 坐标
     * @param {number} y - Y 坐标
     * @param {string} atlasKeyOrImageKey - 图集名或图片 key
     * @param {string} [frameName] - 帧名（可选）
     * @returns {Phaser.Sprite}
     */
    createSprite: function(x, y, atlasKeyOrImageKey, frameName) {
        var key;

        if (atlasKeyOrImageKey === 'texture_atlas') {
            // 旧的 atlas 调用方式
            if (frameName) {
                key = this.frameToKey(frameName);
            } else {
                // 没有帧名时，创建空精灵，之后会设置 loadTexture
                key = 'cat_1_bg'; // 默认图片
            }
        } else {
            // 直接使用图片 key
            key = atlasKeyOrImageKey;
        }

        return game.add.sprite(x, y, key);
    }
};

/**
 * 全局辅助函数 - 创建精灵（兼容旧代码）
 */
function createSprite(x, y, atlasKey, frameName) {
    return SpriteLoader.createSprite(x, y, atlasKey, frameName);
}

/**
 * 加载纹理到精灵 - 兼容旧代码
 * 替代 sprite.loadTexture('texture_atlas', frameName)
 */
function loadSpriteTexture(sprite, atlasKey, frameName) {
    if (atlasKey === 'texture_atlas') {
        var key = SpriteLoader.frameToKey(frameName);
        sprite.loadTexture(key);
    } else {
        sprite.loadTexture(atlasKey, frameName);
    }
}

/**
 * 基于单独图片的动画类
 * 替代 Phaser 原生的基于精灵图集的动画
 */
var SpriteAnimation = function(sprite, name, frameKeys, fps, loop) {
    this.sprite = sprite;
    this.name = name;
    this.frameKeys = frameKeys;
    this.fps = fps || 30;
    this.loop = loop || false;
    this._frame = 0;
    this.isPlaying = false;
    this.onComplete = new Phaser.Signal();
    this._timer = null;
    this._frameInterval = 1000 / this.fps;

    // 定义 frame 属性，设置时自动更新纹理
    var self = this;
    Object.defineProperty(this, 'frame', {
        get: function() {
            return self._frame;
        },
        set: function(value) {
            self._frame = value;
            if (value >= 0 && value < self.frameKeys.length) {
                self._updateFrame();
            }
        }
    });
};

SpriteAnimation.prototype.play = function() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._frame = 0;
    this._updateFrame();
    this._startTimer();
};

SpriteAnimation.prototype.stop = function() {
    this.isPlaying = false;
    if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
    }
};

SpriteAnimation.prototype._startTimer = function() {
    var self = this;
    this._timer = setInterval(function() {
        self._nextFrame();
    }, this._frameInterval);
};

SpriteAnimation.prototype._nextFrame = function() {
    this._frame++;
    if (this._frame >= this.frameKeys.length) {
        if (this.loop) {
            this._frame = 0;
        } else {
            this.stop();
            this.onComplete.dispatch(this.sprite);
            return;
        }
    }
    this._updateFrame();
};

SpriteAnimation.prototype._updateFrame = function() {
    var key = this.frameKeys[this._frame];
    if (key) {
        this.sprite.loadTexture(key);
    }
};

/**
 * Phaser AnimationManager 兼容方法
 * Phaser 在每帧会调用 currentAnim.update()，这里提供空实现
 */
SpriteAnimation.prototype.update = function() {
    // 空实现，动画由我们自己的 timer 控制
    return true;
};

/**
 * 生成帧名列表（兼容 Phaser.Animation.generateFrameNames）
 * @param {string} prefix - 前缀
 * @param {number} start - 起始数字
 * @param {number} stop - 结束数字
 * @param {string} suffix - 后缀
 * @param {number} zeroPad - 数字填充位数
 * @returns {Array} 帧 key 列表
 */
function generateSpriteFrameKeys(prefix, start, stop, suffix, zeroPad) {
    var frames = [];
    for (var i = start; i <= stop; i++) {
        var num = i.toString();
        while (num.length < zeroPad) {
            num = '0' + num;
        }
        // 将 atlas 帧名格式转换为图片 key 格式
        var frameName = prefix + num + (suffix || '');
        var key = SpriteLoader.frameToKey(frameName);
        frames.push(key);
    }
    return frames;
}

/**
 * 为精灵添加动画管理器（兼容层）
 */
SpriteLoader.initAnimations = function(sprite) {
    if (!sprite._spriteAnimations) {
        sprite._spriteAnimations = {};
    }

    // 添加兼容的 animations 对象
    sprite.animations = sprite.animations || {};
    sprite.animations.currentAnim = null;

    sprite.animations.add = function(name, frames, fps, loop) {
        // frames 是帧名数组，转换为 key 数组
        var frameKeys = [];
        for (var i = 0; i < frames.length; i++) {
            frameKeys.push(SpriteLoader.frameToKey(frames[i]));
        }
        var anim = new SpriteAnimation(sprite, name, frameKeys, fps, loop);
        sprite._spriteAnimations[name] = anim;
        // 设置第一个添加的动画为当前动画
        if (!sprite.animations.currentAnim) {
            sprite.animations.currentAnim = anim;
        }
        return anim;
    };

    sprite.animations.play = function(name) {
        var anim = sprite._spriteAnimations[name];
        if (anim) {
            anim.play();
        }
        return anim;
    };

    sprite.animations.stop = function() {
        // 空实现 - Phaser 在 loadTexture 时会调用这个方法
        // 我们不希望它停止我们的自定义动画
        // 如果需要手动停止动画，直接调用 animation.stop()
    };
};

/**
 * 创建带动画支持的精灵
 */
SpriteLoader.createAnimatedSprite = function(x, y, initialFrameKey) {
    var key = this.frameToKey(initialFrameKey) || initialFrameKey;
    var sprite = game.add.sprite(x, y, key);
    this.initAnimations(sprite);
    return sprite;
};