var Cache = function() {
    this.elements = [];
};

Cache.prototype.createCacheObject = function(key, count, fCreate, fOnTake, fOnPut) {
    var objects = [];
    if (count > 0)
        for (var i = 0; i < count; i++) objects.push(fCreate());

    this.elements[key] = {
        fCreate: fCreate,
        fOnTake: fOnTake,
        fOnPut: fOnPut,
        objects: objects
    };
};

Cache.prototype.takeObject = function(key) {
    var object = null;
    var element = this.elements[key];
    if (element) {
        var objects = element.objects;
        if (objects.length > 0) {
            object = objects[0];
            objects.splice(0, 1);
        } else object = element.fCreate();

        element.fOnTake(object);
    } else console.log('Cache - Error: Object by key "' + key + '" not found!');

    return object;
};

Cache.prototype.putObject = function(key, object) {
    var element = this.elements[key];
    if (element) {
        element.fOnPut(object);
        element.objects.push(object);

        // console.log('Cache - Info: Object puted to cache, key "'+key+'", new cache length: ' + element.objects.length);
    }
};

Cache.prototype.logInfo = function() {
    for (var key in this.elements) {
        var element = this.elements[key];
        console.log(key + ':', element);
    }
};
//=================================================================================================================//
Cache.prototype.createCacheSimpleSprite = function(texture, name, initParams, key, count) {
    this.createCacheObject(key, count,
        function() {
            return Cache.createSimpleSprite(texture, name);
        },
        function(sprite) {
            Cache.onTakeSimpleSprite(sprite, initParams);
        },
        function(sprite) {
            Cache.onPutSimpleSprite(sprite);
        });
};

Cache.createSimpleSprite = function(texture, name) {
    var key = name;
    // 如果是 texture_atlas，将帧名转换为图片 key
    if (texture === 'texture_atlas') {
        key = SpriteLoader.frameToKey(name);
        var sprite = game.add.sprite(0, 0, key);
    } else {
        var sprite = game.add.sprite(0, 0, texture, name);
    }
    if (sprite.parent != null) sprite.parent.remove(sprite);
    sprite.visible = false;

    return sprite;
};

Cache.onTakeSimpleSprite = function(sprite, initParams) {
    if (initParams != null) {
        var settableParams = ['x', 'y', 'alpha', 'angle', 'rotation', 'width', 'height']
        for (var parametr in initParams) {
            var value = initParams[parametr];

            if (settableParams.indexOf(parametr) != -1) sprite[parametr] = value;
            else {
                switch (parametr) {
                    case 'anchor':
                        sprite.anchor.setTo(value);
                        break;
                    case 'scaleX':
                        sprite.scale.x = value;
                        break;
                    case 'scaleY':
                        sprite.scale.y = value;
                        break;
                    case 'pivotX':
                        sprite.pivot.x = value;
                        break;
                    case 'pivotY':
                        sprite.pivot.y = value;
                        break;
                }
            }
        }
    }

    sprite.visible = true;
};

Cache.onPutSimpleSprite = function(sprite) {
    if (sprite.parent != null) sprite.parent.remove(sprite);
    sprite.visible = false;
    sprite.alpha = 1;
    sprite.scale.x = 1;
    sprite.scale.y = 1;
    sprite.angle = 0;
    // sprite.pivot.x = 0;
    // sprite.pivot.y = 0;
    // sprite.anchor.setTo(0.5);
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Util = function() {

};

Util.TO_DEGREES = 57.295779513082320876798154814105;
Util.TO_RADIANS = 0.01745329251994329576923;

Util.distance = function(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;

    return Math.sqrt(dx * dx + dy * dy);
}

Util.angle = function(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
};

Util.getRotAngle = function(aX, aY, bX, bY, aR, rS) {
    var mAngle = Math.atan2(bY - aY, bX - aX) * Util.TO_DEGREES;
    var dAngle = aR - mAngle;

    if (dAngle > 180) dAngle = -360 + dAngle;
    else if (dAngle < -180) dAngle = 360 + dAngle;

    if (Math.abs(dAngle) < rS) {
        return -dAngle;
    } else if (dAngle > 0) {
        return -rS;
    } else {
        return rS;
    }
};

Util.normalizeAngle = function(angle) {
    newAngle = angle;
    while (newAngle <= -180) newAngle += 360;
    while (newAngle > 180) newAngle -= 360;
    return newAngle;
}

Util.randomRangeInt = function(min, max) {
    return game.rnd.integerInRange(min, max);
}

Util.randomElement = function(elements) {
    return elements[Util.randomRangeInt(0, elements.length - 1)];
}

Util.getDirectionBetweenCells = function(cell1, cell2) {
    if (cell2.i > cell1.i && cell1.j == cell2.j) return 'right';
    if (cell2.i < cell1.i && cell1.j == cell2.j) return 'left';
    if (cell2.i == cell1.i && cell2.j > cell1.j) return 'down';
    if (cell2.i == cell1.i && cell2.j < cell1.j) return 'up';
};

Util.getDirectionAngle = function(dir) {
    if (dir == 'right') return 0;
    if (dir == 'up') return 270;
    if (dir == 'left') return 180;
    if (dir == 'down') return 90;

    return '';
}

Util.getAngleBetweenDirections = function(dir1, dir2) {
    var v1 = Util.getDirectionVec(dir1);
    var v2 = Util.getDirectionVec(dir2);

    console.log(v1.angle(0, 0));
    return Util.normalizeAngle(Util.angle(v1.x, v1.y, v2.x, v2.y) * Util.TO_DEGREES);
};

Util.getDirectionVec = function(dir) {
    if (dir == 'right') return new Phaser.Point(1, 0);
    if (dir == 'up') return new Phaser.Point(0, -1);
    if (dir == 'left') return new Phaser.Point(-1, 0);
    if (dir == 'down') return new Phaser.Point(0, 1);

    return null;
};

Util.getAntiDirection = function(dir) {
    if (dir == 'right') return 'left';
    if (dir == 'up') return 'down';
    if (dir == 'left') return 'right';
    if (dir == 'down') return 'up';

    return '';
};

Util.tweenTo = function(target, time, params, d, e, onC) {
    var ease = Phaser.Easing.Cubic.Out;
    var delay = 0;
    var scaleX = params.scaleX;
    var scaleY = params.scaleY;
    if (e != null) ease = e;
    if (d > 0) delay = d;

    var tween = game.add.tween(target).to(params, time, ease, true, delay);
    if (onC != undefined) tween.onComplete.add(onC, target);

    if (scaleX != undefined || scaleY != undefined) game.add.tween(target.scale).to({
        x: scaleX,
        y: scaleY
    }, time, ease, true, delay);
    if (params.scaleXY != undefined) game.add.tween(target.scale).to({
        x: params.scaleXY,
        y: params.scaleXY
    }, time, ease, true, delay);

    return tween;
};

Util.setParams = function(target, params) {
    for (var parametr in params) {
        if (parametr == 'scaleX') target.scale.x = params[parametr];
        else if (parametr == 'scaleY') target.scale.y = params[parametr];
        else target[parametr] = params[parametr];
    }
};

// Util.createSpriteAnim = function(anims)
// {
// 	var sprite = game.add.sprite(0, 0, 'texture_atlas');

// 	for(var i = 0; i < )

// 	var frames = Phaser.Animation.generateFrameNames('circle_pickup_', 1, 11, '', 4);
// 	this.pickupAnim = this.circlePickup.animations.add('anim_pickup', frames, 30, false, false);
// 	this.pickupAnim.frame = 1;
// };

Util.addAnimation = function(sprite, data) {
    if (data.sN == undefined) data.sN = 1;
    if (data.fps == undefined) data.fps = 30;
    if (data.loop == undefined) data.loop = false;
    if (data.isCurrent == undefined) data.isCurrent = false;

    // 生成帧 key 列表（使用单独图片格式）
    var frameKeys = generateSpriteFrameKeys(data.name, data.sN, data.n, '', 4);

    // 初始化动画系统
    SpriteLoader.initAnimations(sprite);

    // 创建动画
    var animation = new SpriteAnimation(sprite, data.key, frameKeys, data.fps, data.loop);
    sprite._spriteAnimations[data.key] = animation;

    if (data.isCurrent) {
        animation.frame = 0;
        animation._updateFrame();
        // 设置为当前动画，兼容旧的 animations.currentAnim API
        sprite.animations.currentAnim = animation;
    }

    return animation;
};

Util.clone = function(obj) {
    var copy;

    // Handle the 3 simple types, and null or undefined
    if (null == obj || "object" != typeof obj) return obj;

    // Handle Date
    if (obj instanceof Date) {
        copy = new Date();
        copy.setTime(obj.getTime());
        return copy;
    }

    // Handle Array
    if (obj instanceof Array) {
        copy = [];
        for (var i = 0, len = obj.length; i < len; i++) {
            copy[i] = Util.clone(obj[i]);
        }
        return copy;
    }

    // Handle Object
    if (obj instanceof Object) {
        copy = {};
        for (var attr in obj) {
            if (obj.hasOwnProperty(attr)) copy[attr] = Util.clone(obj[attr]);
        }
        return copy;
    }

    throw new Error("Unable to copy obj! Its type isn't supported.");
};

Util.unique = function(arr) {
    var result = [];

    nextInput:
        for (var i = 0; i < arr.length; i++) {
            var str = arr[i]; // для каждого элемента
            for (var j = 0; j < result.length; j++) { // ищем, был ли он уже?
                if (result[j] == str) continue nextInput; // если да, то следующий
            }
            result.push(str);
        }

    return result;
}

Util.getSign = function(n) {
    if (n >= 0) return 1;
    if (n < 0) return -1;
    //if(n == 0) return 0;
};

Util.checkTagsByFilter = function(tags, filter) {
    if (tags == undefined || tags == null || tags.length == 0) return false;

    var isAnd = filter.type == 'and';
    var isOr = filter.type == 'or';

    var isCheck = (filter.type == 'and') ? true : false;
    for (var i = 0; i < filter.tags.length; i++) {
        if (isAnd) {
            if (tags.indexOf(filter.tags[i]) == -1) {
                isCheck = false;
                break;
            }
        } else if (isOr) {
            if (tags.indexOf(filter.tags[i]) != -1) {
                isCheck = true;
                break;
            }
        }
    }

    return isCheck;
};

Util.getWallMask = function(neighbors) {
    var mask = '';

    for (var i = 0; i < neighbors.length; i++)
        if (neighbors[i] != null) mask += '1';
        else mask += '0';

    return mask;
}
//Util.createText = function()

Util.filterDecorationWallBack = {
    type: 'and',
    tags: ['type_back', 'decoration_wall']
};
Util.filterDecorationPlantBack = {
    type: 'and',
    tags: ['type_back', 'decoration_plant']
};
Util.filterDecorationWallNormal = {
    type: 'and',
    tags: ['type_normal', 'decoration_wall']
};
Util.filterDecorationPlantNormal = {
    type: 'and',
    tags: ['type_normal', 'decoration_plant']
};
Util.filterSpike = {
    type: 'and',
    tags: ['spike']
};
Util.filterFish = {
    type: 'and',
    tags: ['fish']
};
Util.filterStairs = {
    type: 'and',
    tags: ['stairs']
};
Util.filterBlock = {
    type: 'and',
    tags: ['block']
};
Util.filterCatSegment = {
    type: 'and',
    tags: ['cat_segment']
};
Util.filterCatHead = {
    type: 'and',
    tags: ['cat_segment', 'head']
};
Util.filterCatBody = {
    type: 'and',
    tags: ['cat_segment', 'body']
};

Util.filtersCatFall = [Util.filterDecorationWallNormal, Util.filterBlock, Util.filterFish, Util.filterSpike];
Util.filtersBlockFall = [Util.filterDecorationWallNormal, Util.filterBlock, Util.filterFish, Util.filterSpike, Util.filterCatSegment];
Util.filtersFishMagnet = [Util.filterBlock, Util.filterCatSegment];
Util.filtersBlockFallMaxD = [Util.filterDecorationWallNormal, Util.filterBlock, Util.filterFish, Util.filterSpike];


Util.easeMove = Phaser.Easing.Cubic.Out;
Util.easeFall = Phaser.Easing.Quadratic.In;
Util.speedFall = 180.0;
Util.speedMove = 180.0;
Util.timeMove = 7 / 30 * 1000;

Util.getDecorationInfoWallBack = function() {
    return {
        type: 'back',
        kind: 'wall'
    };
}

Util.getDecorationInfoWallNormal = function() {
    return {
        type: 'normal',
        kind: 'wall'
    };
}

Util.getDecorationInfoPlant = function(type, o, n, flipX, shiftX, shiftY) {
    if (o == undefined) o = 'v';
    if (n == undefined) n = 3;
    if (flipX == undefined) flipX = false;
    if (shiftX == undefined) shiftX = 0;
    if (shiftY == undefined) shiftY = 0;

    return {
        type: type,
        kind: 'plant',
        o: o,
        n: n,
        flipX: flipX,
        shiftX: shiftX,
        shiftY: shiftY
    };
}

Util.getBlockInfo = function(kind, isRotate) {
    var matrix = [];

    if (kind == 'x1') matrix = [
        [1]
    ];
    if (kind == 'x2') matrix = [
        [1],
        [1]
    ];
    if (kind == 'x3') matrix = [
        [1],
        [1],
        [1]
    ];
    if (isRotate) matrix = Util.rotateMatrix(matrix);

    return {
        kind: kind,
        matrix: matrix,
        isRotate: isRotate
    };
};

Util.logMatrix2 = function(matrix) {
    var lines = [];
    for (var i = 0; i < matrix.length; i++) {
        for (var j = 0; j < matrix[i].length; j++) {
            if (lines[j] == undefined) lines[j] = 'y[' + j + ']: ';
            lines[j] += ' ' + matrix[i][j];
        }
    }

    console.log('===========Matrix===========');
    for (var i = 0; i < lines.length; i++) console.log(lines[i]);
    console.log('===========******===========');
}

Util.rotateMatrix = function(matrix) {
    var m = [];
    for (var i = 0; i < matrix.length; i++) {
        for (var j = 0; j < matrix[i].length; j++) {
            if (m[j] == undefined) m[j] = [];
            m[j][matrix.length - 1 - i] = matrix[i][j];
        }
    }

    return m;
}

Util.getCellsCenter = function(cells) {
    var minX = undefined;
    var maxX = undefined;
    var minY = undefined;
    var maxY = undefined;

    for (var i = 0; i < cells.length; i++) {
        if (minX == undefined || cells[i].x < minX) minX = cells[i].x;
        if (maxX == undefined || cells[i].x > maxX) maxX = cells[i].x;
        if (minY == undefined || cells[i].y < minY) minY = cells[i].y;
        if (maxY == undefined || cells[i].y > maxY) maxY = cells[i].y;
    }

    return {
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2
    };
};

Util.getCellsFront = function(cells, dir) {
    var cs = [];

    var parametr;
    var value;
    if (dir == 'down' || dir == 'up') {
        parametr = 'i';
        value = 'j';
    } else if (dir == 'left' || dir == 'right') {
        parametr = 'j';
        value = 'i';
    }

    for (var i = 0; i < cells.length; i++) {
        if (cs.length == 0) cs.push(cells[i]);
        else {
            var c = getMax(cells[i][parametr]);
            if (c == null) cs.push(cells[i]);
            else if (isRight(cells[i][value], c[value])) {
                cs.splice(cs.indexOf(c), 1);
                cs.push(cells[i]);
            }
        }
    }

    function getMax(p) {
        var c = null;
        var v = undefined
        for (var i = 0; i < cs.length; i++) {
            var vN = cs[i][value];

            if (cs[i][parametr] == p && (v == undefined || isRight(vN, v))) {
                c = cs[i];
                v = vN;
            }
        }

        return c;
    }

    function isRight(v1, v2) {
        if (dir == 'down') return v1 >= v2;
        if (dir == 'up') return v1 <= v2;
        if (dir == 'right') return v1 >= v2;
        if (dir == 'left') return v1 <= v2;
    }

    return cs;
};

var TweenAnimation = function(object, timelines) {
    if (timelines == undefined) timelines = [];

    this.object = object;
    this.timelines = timelines;
    this.timeline = null;

    this.keyFrame = null;
    this.loop = false;

    this.tween = null;
};

TweenAnimation.prototype.setTimeline = function(timeline) {
    this.timeline = this.timelines[timeline];
};

TweenAnimation.prototype.gotoAndPlay = function(n, timeline) {
    if (timeline != undefined) this.setTimeline(timeline);

    this.setOnKeyFrame(n);
    this.playTo(this.timeline.getKeyFrame(n + 1))
};

TweenAnimation.prototype.stop = function() {
    if (this.tween != null) {
        game.tweens.remove(this.tween);

        this.tween = null;
    }
};

TweenAnimation.prototype.playTo = function(keyFrame) {
    var self = this;

    //console.log(keyFrame, this.timeline.keyFrames);
    if (keyFrame == null) return;
    else {
        var time = (keyFrame.frame - this.keyFrame.frame) / 30 * 1000;

        if (this.keyFrame.data == null) setTimeout(playNext, time);
        else {
            this.tween = Util.tweenTo(this.object, time, keyFrame.data, 0, this.keyFrame.transition, playNext);
        }
    }

    function playNext() {
        //console.log('play_next');
        self.tween = null;

        var nextKeyFrame = self.timeline.getKeyFrame(keyFrame.n + 1);
        if (nextKeyFrame != null) {
            self.setOnKeyFrame(keyFrame.n);
            self.playTo(nextKeyFrame);
        } else if (self.loop) {
            self.gotoAndPlay(1);
        }
    };
};

TweenAnimation.prototype.setOnKeyFrame = function(n) {
    if (this.keyFrame != null && this.keyFrame.n == n) return;

    this.keyFrame = this.timeline.getKeyFrame(n);
    if (this.keyFrame == null) console.log('ERRRR keyFrame:', n, 'timeline', this.timeline);
    var data = this.keyFrame.data;

    if (data == null) this.object.visible = false;
    else {
        this.object.visible = true;
        Util.setParams(this.object, data);
    }
};

var TweenAnimationTimeline = function() {
    this.keyFrames = [];

    for (var i = 0; i < arguments.length; i++) {
        if (i % 3 == 0) {
            var frame = arguments[i];
            var data = arguments[i + 1];
            var transition = (arguments[i + 2] != undefined) ? arguments[i + 2] : null;
            var keyFrame = {
                frame: frame,
                data: data,
                transition: transition
            };

            this.keyFrames.push(keyFrame)
        }
    }

    if (this.keyFrames.length > 0 && this.keyFrames[0].frame > 1) this.keyFrames.unshift({
        frame: 1,
        data: null,
        transition: null
    });

    for (var i = 0; i < this.keyFrames.length; i++) this.keyFrames[i].n = i + 1;
};

TweenAnimationTimeline.prototype.getKeyFrame = function(n) {
    if (n < 1 || n > this.keyFrames.length) return null;

    return this.keyFrames[n - 1];
    // for(var i = 0; i < this.keyFrames.length; i++)
    // {
    // 	if(this.keyFrames[i].frame == frame) return this.keyFrames[i];
    // }

    //return null;
};

Util.setTimer = function(f, delay) {
    var timer = game.time.create(true);
    timer.add(delay, f);
    timer.start();
};