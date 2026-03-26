//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Cat = function(cell) {
    //console.log('Cat: create!');

    this.app = App.getInstance();

    this.cell = cell;
    this.field = cell.field;
    this.state = 'wait';

    this.emotion = 'none';
    this.nextEmotion = 'none';
    this.emotions = [];

    this.isExist = true;

    this.segmentsMoveCompleteCount = 0;
    this.moveType = '';
    this.isOnStairs = false;
    this.isComplete = false;

    this.segments = [];

    this.tummy = new TummyChain(this.field.layerCat);

    this.head = new Cat.Segment(this, this.cell, 'head');

    this.field.cat = this;

    this.field.addObject(this);
    this.field.addPhyObject(this);

    App.getInstance().addForUpdate(this.update, this);

    this.initEmotions();

    this.onMoveListeners = [];

    this.downZ = this.head.cell.j;
};

Cat.prototype.addOnMoveListener = function(f, c) {
    this.onMoveListeners.push({
        f: f,
        c: c
    });
};

Cat.prototype.initEmotions = function() {
    for (var key in this.emotions) {
        var emotion = this.emotions[key];
        emotion.onComplete.add(this.onEmotionComplete, this);
    }

    this.emotionHappyDelay = Util.randomRangeInt(12 * 60, 18 * 60);
    this.isEmotionFish = false;
    this.emotionFishPhase = 'start';

    this.playEmotionLoop();
};

Cat.prototype.onEmotionComplete = function() {
    var prevEmotion = this.emotion;
    this.emotion = 'none';

    if (this.isEmotionFish) this.playEmotion('fish_loop');
    else if (prevEmotion == 'fish_loop') this.playEmotion('fish_end');
    else if (this.nextEmotion != 'none') {
        this.playEmotion(this.nextEmotion);
        this.nextEmotion = 'none';
    }
    //this.playEmotion('fish');
};

Cat.prototype.playEmotion = function(key, isSetNext) {
    if (!this.isExist) return;
    if (isSetNext == undefined) isSetNext = false;

    if (this.key == 'none') {
        this.emotion = 'none';
        return;
    }

    //if(key == 'fish') key += '_'+this.emotionFishPhase;

    var emotion = this.emotions[key];

    if (this.emotion == 'none') {
        this.emotion = key;
        emotion.frame = 1;
        emotion.play();

        if (this.emotion == 'wait_2') this.head.do('play_paw_anim');
    } else if (isSetNext) this.nextEmotion = key;
};

Cat.prototype.playEmotionLoop = function(d) {
    var self = this;
    if (d == undefined) d = 0;
    var delay = Util.randomRangeInt(3500, 6000) + d;

    setTimeout(function() {
        if (self.isExist && !self.isComplete && !self.isOnStairs && self.emotion == 'none') {
            var n = Util.randomRangeInt(1, 100);
            if (self.emotionHappyDelay == 0) {
                self.playEmotion('wait_2');
                self.emotionHappyDelay = Util.randomRangeInt(12 * 60, 18 * 60);
            } else if (n <= 10) self.playEmotionLoop();
            else if (n <= 70) self.playEmotion('wait_1');
            else if (n <= 100) {
                self.playEmotion('wait_1');
                playDelayedEmotion('wait_1', 500);
            }
            //self.checkBesideFish();
            //if(self.emotion == 'none') self.playEmotion(Util.randomElement(['wait_1', 'wait_2']));

            self.playEmotionLoop();
        } else if (self.isExist && !self.isComplete && !self.isOnStairs) self.playEmotionLoop();
    }, delay);

    function playDelayedEmotion(key, delay) {
        setTimeout(function() {
            if (self.isExist && self.emotion == 'none') self.playEmotion(key);
        }, delay);
    }
};

Cat.prototype.addSegment = function(segment, n) {
    if (n == undefined) this.segments.push(segment);
    else this.segments.splice(n, 0, segment);

    this.updateSegmentsJoints();

    this.field.sortCatContainer();
};

Cat.prototype.removeSegment = function(segment) {
    var n = this.segments.indexOf(segment);
    this.segments.splice(n, 1);

    //this.updateSegmentsJoints();

    //this.field.sortCatContainer();
};

Cat.prototype.updateSegmentsJoints = function() {
    for (var i = 0; i < this.segments.length; i++) {
        var segment = this.segments[i];
        var prev = (i > 0) ? this.segments[i - 1] : null;
        var next = (i < this.segments.length - 1) ? this.segments[i + 1] : null;
        segment.updateJoints(prev, next);
    }

    //for(var i = 0; i < this.segments.length; i++) this.segments[i].fallComplete();
    for (var i = 0; i < this.segments.length; i++) this.segments[i].updateTummyVisible();
};

Cat.prototype.move = function(dir) {
    var self = this;

    if (this.state == 'wait' && !this.isComplete) {
        // if(dir == 'up' && this.isOnStairs)
        // {
        // 	var t = 'normal';
        // 	if(this.isOnStairs) t = 'stairs';

        // 	for(var i = this.segments.length-1; i >= 0; i--)
        // 	{
        // 		if(i > 0) this.segments[i].move({cell:this.segments[i-1].cell, type:t});
        // 	}
        // 	this.head.move({cell:cell, type:t});

        // 	return;
        // }

        var sX = 0;
        var sY = 0;

        if (dir == 'up') sY = -1;
        if (dir == 'right') sX = 1;
        if (dir == 'left') sX = -1;
        if (dir == 'down') sY = 1;

        var cell = this.field.getCellByIJ(this.cell.i + sX, this.cell.j + sY);
        if (!this.isOnStairs && !((cell != null) && !this.field.isRequestCheckFall && this.field.isPhyWait())) return;

        this.moveData = this.getMoveData(cell, dir);
        this.moveData.dir = dir;

        if (this.moveData.type != 'none') {
            this.field.saveFieldState();
            this.state = 'move';
        } else {
            var jT = (dir == 'right' || dir == 'left') ? 'h' : 'v';
            this.tweenJelly(null, 'lite_' + jT);
            this.app.playSound('sound_error_move');
        }

        //console.log(this.field.phyObjects);

        if (this.moveData.type != 'none' && this.moveData.type != 'spike' && !this.isOnStairs) this.app.playSound('sound_cat_move', 0.6);

        if (this.moveData.type == 'normal') {
            var t = 'normal';
            if (this.isOnStairs) t = 'stairs';

            for (var i = this.segments.length - 1; i >= 0; i--) {
                if (i > 0) this.segments[i].move({
                    cell: this.segments[i - 1].cell,
                    type: t
                });
            }
            this.head.move({
                cell: cell,
                type: t
            });
        }

        if (this.moveData.type == 'push_block') {
            for (var i = this.segments.length - 1; i >= 0; i--) {
                if (i > 0) this.segments[i].move({
                    cell: this.segments[i - 1].cell,
                    type: 'normal'
                });
            }
            this.head.move({
                cell: cell,
                type: 'normal'
            });

            for (var i = 0; i < this.moveData.blockData.blocks.length; i++) this.moveData.blockData.blocks[i].move({
                dir: dir,
                distance: 1,
                ease: Util.easeMove,
                speed: Util.speedMove
            });
        }

        if (this.moveData.type == 'eat_fish') {
            var fish = this.moveData.fish;
            fish.eat();

            var segment = new Cat.Segment(this, this.cell, 'body', 1);

            this.head.move({
                cell: cell,
                type: 'normal'
            });
        }

        if (this.moveData.type == 'spike') {
            this.onMoveComplete();
            this.onFallOnSpikes();
            return;
        }

        this.isEmotionFish = false;
        this.field.checkFishsMagnet();

        for (var i = 0; i < this.onMoveListeners.length; i++) this.onMoveListeners[i].f.call(this.onMoveListeners[i].c, this.moveData);

        this.app.level.do('cat_move', this.moveData);
    }
};

Cat.prototype.getMoveData = function(cell, dir) {
    if (this.isOnStairs && !this.isComplete) return {
        type: 'normal',
        segmentsMoveCompleteCount: 0
    };

    var fish = cell.getObjectByFilter(Util.filterFish);
    if (fish != null) return {
        type: 'eat_fish',
        segmentsMoveCompleteCount: 0,
        fish: fish
    };

    var spike = cell.getObjectByFilter(Util.filterSpike);
    if (spike != null) return {
        type: 'spike',
        segmentsMoveCompleteCount: 0,
        spike: spike
    };

    var block = cell.getObjectByFilter(Util.filterBlock);
    if (block != null) {
        var blockData = block.isCanMove(dir);
        if (blockData.isCan) return {
            type: 'push_block',
            segmentsMoveCompleteCount: 0,
            blockData: blockData
        };
    }

    var filters = [Util.filterDecorationWallNormal, Util.filterBlock, Util.filterCatSegment];
    if (cell.getObjectsByFilters(filters).length == 0) return {
        type: 'normal',
        segmentsMoveCompleteCount: 0
    };

    return {
        type: 'none'
    };
};

Cat.prototype.onSegmentMoveComplete = function(segment) {
    if (this.state == 'move') {
        this.moveData.segmentsMoveCompleteCount++;
        if ((this.moveData.type == 'normal' || this.moveData.type == 'push_block' || this.moveData.type == 'stairs') && this.moveData.segmentsMoveCompleteCount == this.segments.length) this.onMoveComplete();
        else if (this.moveData.type == 'eat_fish' && this.moveData.segmentsMoveCompleteCount == 1) this.onMoveComplete();
    }
};

Cat.prototype.onMoveComplete = function() {
    var self = this;

    if (this.state == 'move') {
        this.state = 'wait';
        this.moveData = null;

        for (var i = 0; i < this.segments.length; i++) this.segments[i].updateVisible();

        //this.updateDownZ();

        this.checkBesideFish();

        if (!this.isComplete && !this.isOnStairs) {
            var stairs = this.head.cell.getObjectByFilter(Util.filterStairs);
            if (stairs != null) this.isOnStairs = true;
            else this.field.requestCheckFall();
        }

        if (!this.isComplete && this.isOnStairs) {
            var back = this.segments[this.segments.length - 1];
            if (back.cell.j < this.field.fieldTopBorder - 1) {
                this.isComplete = true;
                this.app.level.levelComplete();
            } else this.move('up');
        }
    }
};

Cat.prototype.updateMaxFallD = function() {
    //this.maxFallD = 0;

    var cells = [];
    for (var i = 0; i < this.segments.length; i++) cells.push(this.segments[i].cell);

    var fall = this.field.getObjectFall(cells, Util.filtersCatFall);
    this.maxFallD = fall.d;

    var mY = cells[0].j;
    for (var i = 1; i < cells.length; i++)
        if (cells[i].j > mY) mY = cells[i].j;
    this.maxFallD = -mY;
};

Cat.prototype.checkBesideFish = function() {
    var checkDirs = [];

    var dir = Util.getDirectionBetweenCells(this.head.cell, this.head.next.cell);
    checkDirs.push(Util.getAntiDirection(dir));
    if (dir == 'up') dir = 'right';
    else if (dir == 'right') dir = 'down';
    else if (dir == 'down') dir = 'left';
    else if (dir == 'left') dir = 'up';
    checkDirs.push(dir);

    for (var i = 0; i < checkDirs.length; i++) {
        dir = checkDirs[i];
        var c = this.cell.getNeighbor(dir);
        var fish = this.cell.getNeighbor(dir, Util.filterFish);
        if (fish != null) {
            this.playEmotion('fish_start', true);
            this.isEmotionFish = true;
            return;
        }
    }

    this.field.checkFishsMagnet();
};

Cat.prototype.update = function() {
    //if(this.isOnStairs && this.state == 'wait' && !this.isComplete) this.move('up');

    if (this.emotionHappyDelay > 0) this.emotionHappyDelay--;

    this.tummy.update();
};

Cat.prototype.checkFall = function() {
    var self = this;

    if (this.isOnStairs) return;

    var cells = [];
    for (var i = 0; i < this.segments.length; i++) cells.push(this.segments[i].cell);

    var fall = this.field.getObjectFall(cells, Util.filtersCatFall);

    var isFallOut = false;
    var isOnSpikes = false;
    var spikesCount = 0;
    for (var i = 0; i < fall.cells.length; i++) {
        var c = fall.cells[i];
        var spike = c.getObjectByFilter(Util.filterSpike);
        if (spike != null) spikesCount++;
        if (c.j > this.field.fieldBotBorder) isFallOut = true;
    }
    isOnSpikes = spikesCount == fall.cells.length;

    if (fall.d > 0) {
        this.state = 'fall';

        this.isEmotionFish = false;

        var fallD = fall.d;

        for (var i = 0; i < this.segments.length; i++) {
            var segment = this.segments[i];

            segment.cell.removeObject(segment);
            segment.cell = this.field.getCellByIJ(segment.cell.i, segment.cell.j + fall.d);
            segment.cell.addObject(segment);
            if (segment.kind == 'head') this.cell = segment.cell;
        }

        if (isFallOut) {
            var frontUp = Util.getCellsFront(cells, 'up');
            var upJ = frontUp[0].j;
            fallD = this.field.fieldBotBorder - upJ + 4;
            //console.log(fallD);
        } else {
            for (var i = 0; i < cells.length; i++) {
                var nextC = this.field.getCellByIJ(cells[i].i, cells[i].j + fall.d);
                nextC.addObject(this.segments[i]);
            }

            this.checkBesideFish();
        }

        this.field.tweenFall(this.field.layerCat, fallD, function() {
            if (self.isExist) {
                for (var i = 0; i < self.segments.length; i++) self.segments[i].updateVisible();
                self.field.layerCat.x = 0;
                self.field.layerCat.y = 0;

                self.checkBesideFish();

                if (isFallOut) {
                    self.destroy();
                    self.app.level.restartLevel();
                    return;
                }

                if (isOnSpikes) {
                    self.onFallOnSpikes();
                    return;
                }

                if (!isFallOut && !isOnSpikes) {
                    self.tweenJelly(function() {
                        self.state = 'wait';
                    });

                    if (self.emotion == 'none' && Util.randomRangeInt(1, 3) > 1) self.playEmotion('wait_2');

                    var filtersDust = [Util.filterCatSegment, Util.filterBlock, Util.filterDecorationWallNormal];
                    for (var i = 0; i < fall.cells.length; i++) {
                        var c = fall.cells[i];
                        var cR = c.getNeighbor('right');
                        var cL = c.getNeighbor('left');
                        if (cR != null && cR.getObjectsByFilters(filtersDust).length > 0) {
                            var cU = cR.getNeighbor('up');
                            if (cU != null && cU.getObjectsByFilters(filtersDust).length == 0) new EffDust(c);
                        }
                        if (cL != null && cL.getObjectsByFilters(filtersDust).length > 0) {
                            var cU = cL.getNeighbor('up');
                            if (cU != null && cU.getObjectsByFilters(filtersDust).length == 0) new EffDust(c, true);
                        }
                    }

                    for (var i = 0; i < self.segments.length; i++) self.segments[i].fallComplete();
                    for (var i = 0; i < self.segments.length; i++) self.segments[i].updateTummyVisible();

                    self.app.playSound('sound_fall');
                }
            }
        });
    } else if (isOnSpikes) this.onFallOnSpikes();

    //console.log(Util.getCellsCenter());
};

Cat.prototype.tweenJelly = function(onC, t) {
    this.field.layerCat.x = 0;
    this.field.layerCat.y = 0;

    var cells = [];
    for (var i = 0; i < this.segments.length; i++) cells.push(this.segments[i].cell);

    var layer = this.field.layerCat;
    var pCenter = Util.getCellsCenter(cells);
    pCenter.y += 60;

    layer.pivot.x = pCenter.x - layer.x;
    layer.pivot.y = pCenter.y - layer.y;
    layer.x = pCenter.x;
    layer.y = pCenter.y;


    var t1 = 3;
    var t2 = 5;
    var size = '5';
    var ease = Phaser.Easing.Back.Out;

    var w = 14;
    var h = 8;

    if (t == 'lite_v') {
        //console.log('zz');
        t1 = 2;
        t2 = 3;
        w = 4;
        h = 6;
        size = '0';
        ease = Phaser.Easing.Linear.None;
    }

    if (t == 'lite_h') {
        //console.log('zz');
        t1 = 2;
        t2 = 3;
        w = -6;
        h = -4;
        size = '0';
        ease = Phaser.Easing.Linear.None;
    }

    var sX = (layer.width + w) / layer.width;
    var sY = (layer.height - h) / layer.height;

    Util.tweenTo(layer, t1 / 30 * 1000, {
        scaleX: sX,
        scaleY: sY,
        y: '+' + size
    }, 0, ease, function() {
        Util.tweenTo(layer, t2 / 30 * 1000, {
            scaleX: 1.0,
            scaleY: 1.0,
            y: '-' + size
        }, 0, ease, function() {
            if (onC != undefined && onC != null) onC();
        });
    });
};

Cat.prototype.onFallOnSpikes = function() {
    console.log('Cat fall on Spikes!');
    this.destroy();
    this.app.level.restartLevel();
};

Cat.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        while (this.segments.length > 0) this.segments[this.segments.length - 1].destroy();

        this.head = null;

        this.field.removeObject(this);
        this.field.removePhyObject(this);
        this.field.cat = null;

        this.state = '';
        this.moveType = '';

        this.tummy.destroy();

        this.field = null;
        this.cell = null;

        this.onMoveListeners = null;

        App.getInstance().removeForUpdate(this.update);
    }
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
Cat.Segment = function(cat, cell, kind, n) {
    //Phaser.Group.call(this, game);


    var self = this;

    this.cell = cell;
    this.cat = cat;
    this.field = this.cat.field;
    this.kind = kind;
    this.tags = ['cat_segment', kind];
    this.isExist = true;

    this.state = 'wait';

    this.prev = null;
    this.next = null;

    this.nextCell = null;

    if (this.kind == 'head' || this.kind == 'back') {
        this.groupD = game.add.group();
        this.cat.field.layerCat.add(this.groupD);
        this.groupD.z_index = 5;
    }

    this.bg = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/bg');
    this.cat.field.layerCat.add(this.bg);
    this.bg.pivot.x = 60 / 2 + this.bg.width - 60;
    this.bg.pivot.y = 60 / 2 + this.bg.height - 60;
    this.bg.z_index = 15;

    this.buferBg = game.add.sprite(this.cell.x, this.cell.y, 'texture_atlas', 'cat_1/bg');
    this.cat.field.layerCat.add(this.buferBg);
    this.buferBg.anchor.setTo(0.5);
    this.buferBg.visible = false;
    this.buferBg.z_index = 10;

    this.joint = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/joint');
    this.cat.field.layerCat.add(this.joint);
    this.joint.width = 40;
    this.joint.height = 60;
    this.joint.anchor.setTo(0.5);
    this.joint.visible = false;
    this.joint.z_index = 10;

    this.buferJoint = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/joint');
    this.cat.field.layerCat.add(this.buferJoint);
    this.buferJoint.width = 40;
    this.buferJoint.height = 60;
    this.buferJoint.anchor.setTo(0.5);
    this.buferJoint.visible = false;
    this.buferJoint.z_index = 10;

    if (this.kind == 'head' || this.kind == 'back') {
        this.groupU = game.add.group();
        this.cat.field.layerCat.add(this.groupU);
        this.groupU.z_index = 100;
    }

    if (this.kind == 'head') this.initAsHead();
    if (this.kind == 'body') this.initAsBody();
    if (this.kind == 'back') this.initAsBack();

    var sX = 0;
    var sY = 0;
    if (this.kind == 'head') {
        sX = 25;
        sY = 0;
    }

    this.tummySegment = new TummyChainSegment(this.cat.tummy, this.cell, sX, sY, n, this);

    this.cell.addObject(this);

    this.cat.addSegment(this, n);

    this.field.sortCatContainer();

    App.getInstance().addForUpdate(this.update, this);

    this.stairsN = 0;
};
// Cat.Segment.prototype = Object.create(Phaser.Group.prototype);
// Cat.Segment.prototype.constructor = Cat.Segment;

Cat.Segment.prototype.initAsHead = function() {
    this.face = game.add.sprite(0, 0, 'texture_atlas');
    this.groupU.add(this.face);
    this.cat.emotions['wait_1'] = Util.addAnimation(this.face, {
        key: 'wait_1',
        name: 'cat_1/face_',
        sN: 1,
        n: 12,
        isCurrent: true
    });
    this.cat.emotions['wait_2'] = Util.addAnimation(this.face, {
        key: 'wait_2',
        name: 'cat_1/face_',
        sN: 65,
        n: 103
    });
    this.cat.emotions['fish_start'] = Util.addAnimation(this.face, {
        key: 'fish_start',
        name: 'cat_1/face_',
        sN: 21,
        n: 27
    });
    this.cat.emotions['fish_loop'] = Util.addAnimation(this.face, {
        key: 'fish_loop',
        name: 'cat_1/face_',
        sN: 28,
        n: 34
    });
    this.cat.emotions['fish_end'] = Util.addAnimation(this.face, {
        key: 'fish_end',
        name: 'cat_1/face_',
        sN: 56,
        n: 64
    });
    this.face.pivot.x = 10;
    this.face.pivot.y = 47 / 2 + 4;

    this.ears = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/ears');
    this.groupU.add(this.ears);
    this.ears.pivot.x = -16;
    this.ears.pivot.y = 25;
    this.ears.sendToBack();

    this.pawLeft = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/paw_left');
    this.groupD.add(this.pawLeft);
    this.pawLeft.pivot.x = 15;
    this.pawLeft.pivot.y = 40;
    this.pawLeft.sendToBack();

    this.pawRight = game.add.sprite(-7, 32, 'texture_atlas', 'cat_1/paw_right');
    this.groupU.add(this.pawRight);
    this.pawRight.pivot.x = 8;
    this.pawRight.pivot.y = 24;

    //this.initTummy();
};

Cat.Segment.prototype.initAsBody = function() {
    //this.initTummy();
};

Cat.Segment.prototype.initAsBack = function() {
    this.pawLeft = game.add.sprite(0, -18, 'texture_atlas', 'cat_1/paw_left');
    this.groupD.add(this.pawLeft);
    this.pawLeft.pivot.x = 17 / 2;
    this.pawLeft.pivot.y = 40;
    this.pawLeft.sendToBack();
    this.pawLeft.angle = -90;

    this.pawRight = game.add.sprite(0, 22, 'texture_atlas', 'cat_1/paw_right');
    this.groupU.add(this.pawRight);
    this.pawRight.pivot.x = 17 / 2;
    this.pawRight.pivot.y = 40;
    this.pawRight.angle = -90;

    //this.initTummy();
};

Cat.Segment.prototype.do = function(action, data) {
    var self = this;

    if (this.kind == 'head' && action == 'play_paw_anim' && this.state == 'wait') {
        Util.tweenTo(this.pawLeft, 20 / 30 * 1000, {
            angle: -12
        }, 0, Phaser.Easing.Back.Out, function() {
            if (self.state == 'wait') Util.tweenTo(self.pawLeft, 15 / 30 * 1000, {
                angle: 0
            }, 0);
        });
        Util.tweenTo(this.pawLeft.pivot, 20 / 30 * 1000, {
            x: 18,
            y: 37
        }, 0, Phaser.Easing.Back.Out, function() {
            if (self.state == 'wait') Util.tweenTo(self.pawLeft.pivot, 15 / 30 * 1000, {
                x: 15,
                y: 40
            }, 0);
        });
        Util.tweenTo(this.pawRight, 12 / 30 * 1000, {
            angle: -12
        }, 8 / 30 * 1000, Phaser.Easing.Back.Out, function() {
            if (self.state == 'wait') Util.tweenTo(self.pawRight, 15 / 30 * 1000, {
                angle: 0
            }, 0);
        });
        // Util.tweenTo(this.pawLeft.pivot, 20 / 30 * 1000, {x:18, y:37}, 0, Phaser.Easing.Back.Out, function()
        // {
        // 	Util.tweenTo(self.pawLeft.pivot, 15 / 30 * 1000, {x:15, y:40}, 0);
        // });
    }
};

Cat.Segment.prototype.update = function() {
    // if(this.kind == 'head') 
    // {
    // 	console.log(this.angleToNext);
    // 	this.face.angle = this.angleToNext;
    // }
    //console.log('zzz');
    //this.bg.angle = -this.angle;
};

Cat.Segment.prototype.initTummy = function() {
    // this.tummyCircle = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_circle');
    // this.cat.field.layerCat.add(this.tummyCircle);
    // this.tummyCircle.anchor.setTo(0.5);
    // this.tummyCircle.z_index = 50;

    // this.tummyRectPrev = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_rect');
    // this.cat.field.layerCat.add(this.tummyRectPrev);
    // this.tummyRectPrev.width = 30;
    // this.tummyRectPrev.pivot.y = 25/2;
    // this.tummyRectPrev.z_index = 50;

    // this.tummyRectNext = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_rect');
    // this.cat.field.layerCat.add(this.tummyRectNext);
    // this.tummyRectNext.width = 30;
    // this.tummyRectNext.pivot.y = 25/2;
    // this.tummyRectNext.z_index = 50;

    // if(this.kind == 'head')
    // {
    // 	this.buferTummyCircle = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_circle');
    // 	this.cat.field.layerCat.add(this.buferTummyCircle);
    // 	this.buferTummyCircle.anchor.setTo(0.5);
    // 	this.buferTummyCircle.z_index = 50;

    // 	this.buferTummyRect = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_rect');
    // 	this.cat.field.layerCat.add(this.buferTummyRect);
    // 	this.buferTummyRect.width = 30;
    // 	this.buferTummyRect.pivot.y = 25/2;
    // 	this.buferTummyRect.z_index = 50;
    // 	this.buferTummyRect.visible = false;
    // }
};

Cat.Segment.prototype.updateTummy = function() {
    // var self = this;

    // this.tummyRectPrev.visible = false;
    // this.tummyRectNext.visible = false;
    // if(this.buferTummyRect != null) this.buferTummyRect.visible = false;
    // if(this.buferTummyCircle != null) this.buferTummyCircle.visible = false;

    // var prevCell = (this.prev == null)?null:this.prev.cell;
    // var nextCell = (this.next == null)?null:this.next.cell;
    // if(nextCell == this.cell) nextCell = nextCell.next;

    // var p = this.getTummyP(this.cell, prevCell, nextCell, 'center', this.kind);
    // this.tummyCircle.x = p.x;
    // this.tummyCircle.y = p.y;

    //var w = 40;

    // if(this.prev != null) 
    // {
    // 	p = this.getTummyP(this.cell, prevCell, nextCell, 'prev', this.kind);

    // 	this.tummyRectPrev.x = p.x;
    // 	this.tummyRectPrev.y = p.y;
    // 	this.tummyRectPrev.angle = p.angle;
    // 	this.tummyRectPrev.width = p.w;
    // 	this.tummyRectPrev.visible = true;
    // }
    // if(this.next != null)
    // {
    // 	// p = this.getTummyP(this.cell, prevCell, nextCell, 'next', this.kind);
    // 	// this.tummyRectNext.x = p.x;
    // 	// this.tummyRectNext.y = p.y;
    // 	// this.tummyRectNext.angle = p.angle;
    // 	// this.tummyRectNext.width = p.w;
    // 	this.tummyRectNext.visible = true;
    // 	this.tummyRectNext.x = this.tummyCircle.x;
    // 	this.tummyRectNext.y = this.tummyCircle.y;

    // 	var dToNext = Util.distance(this.tummyCircle.x, this.tummyCircle.y, this.next.tummyCircle.x, this.next.tummyCircle.y);
    // 	var aToNext = Util.angle(this.tummyCircle.x, this.tummyCircle.y, this.next.tummyCircle.x, this.next.tummyCircle.y);

    // 	this.tummyRectNext.width = dToNext;
    // 	this.tummyRectNext.angle = aToNext * Util.TO_DEGREES;
    // }
};

Cat.Segment.prototype.getTummyP = function(cell, cellPrev, cellNext, part, type) {
    // var dirPrev = '';
    // var dirNext = '';
    // if(cellPrev != null) dirPrev = Util.getDirectionBetweenCells(cell, cellPrev);
    // if(cellNext != null) dirNext = Util.getDirectionBetweenCells(cell, cellNext);

    // var angle = 0;
    // if(part == 'prev') angle = Util.getDirectionAngle(dirPrev);
    // if(part == 'next') angle = Util.getDirectionAngle(dirNext);

    // var x = cell.x;
    // var y = cell.y;
    // var w = 40;

    // if(type == 'head' && dirNext != null && dirNext != '')
    // {
    // 	var vec = Util.getDirectionVec(dirNext);
    // 	var sX = vec.x * 25;
    // 	var sY = vec.y * 25;
    // 	x += sX;
    // 	y += sY;
    // }

    // console.log(type);

    // var s = 0;
    // var dirPrevS = (cellPrev != null)?Util.getDirectionBetweenCells(cellPrev, cell):'';
    // var dirNextS = (cellNext != null)?Util.getDirectionBetweenCells(cell, cellNext):'';

    // if(part == 'center' && dirPrevS != '' && direction != '')
    // {

    // }
    // if(dirPrevS != '' && dirNextS != '' && dirPrevS != dirNextS)
    // {
    // 	if(dirPrevS == 'down') x -= s; if(dirPrevS == 'up') x += s;
    // 	if(dirPrevS == 'left') y -= s; if(dirPrevS == 'right') y += s;	
    // 	if(dirNextS == 'down') x -= s; if(dirNextS == 'up') x += s;
    // 	if(dirNextS == 'left') y -= s; if(dirNextS == 'right') y += s;		
    // }
    // else if(dirPrevS != '' && (part == 'prev' || part == 'center'))
    // {
    // 	if(dirPrevS == 'down') x -= s; if(dirPrevS == 'up') x += s;
    // 	if(dirPrevS == 'left') y -= s; if(dirPrevS == 'right') y += s;		
    // }
    // else if(dirNextS != '' && (part == 'next' || part == 'center'))
    // {
    // 	if(dirNextS == 'down') x -= s; if(dirNextS == 'up') x += s;
    // 	if(dirNextS == 'left') y -= s; if(dirNextS == 'right') y += s;		
    // }
    //console.log('x');

    return {
        x: x,
        y: y,
        w: w,
        angle: angle
    };
};

Cat.Segment.prototype.updateJoints = function(prev, next) {
    this.prev = prev;
    this.next = next;

    this.updateVisible();
};

Cat.Segment.prototype.updateVisible = function() {
    this.bg.x = this.cell.x;
    this.bg.y = this.cell.y;

    this.buferJoint.visible = false;
    this.buferBg.visible = false;

    // Update Joint
    if (this.next != null && this.cell != this.next.cell) {
        var p = Cat.Segment.getJointPosition(this.cell, this.next.cell);

        this.joint.visible = true;
        this.joint.x = p.x;
        this.joint.y = p.y;
        this.joint.width = 40;
        this.joint.angle = p.angle;
    } else this.joint.visible = false;

    if (this.kind == 'head' && this.next != null && this.next.cell != this.cell) {
        var a = Util.getDirectionAngle(Util.getDirectionBetweenCells(this.next.cell, this.cell));
        this.groupD.angle = a;
        this.groupU.angle = a;
    }

    if (this.kind == 'back' && this.prev != null && this.prev.cell != this.cell) {
        var a = Util.getDirectionAngle(Util.getDirectionBetweenCells(this.cell, this.prev.cell));
        this.groupD.angle = a;
        this.groupU.angle = a;
    }

    if (this.groupU != null) {
        this.groupU.x = this.cell.x;
        this.groupU.y = this.cell.y;
    }

    if (this.groupU != null) {
        this.groupD.x = this.cell.x;
        this.groupD.y = this.cell.y;
    }

    this.updateTummy();
};

Cat.Segment.prototype.move = function(data) {
    var self = this;

    if (this.state != 'wait' || data.cell == null) {
        this.cat.onSegmentMoveComplete(this);
        return;
    }

    this.state = 'move';

    this.moveData = data;
    this.moveData.time = Util.timeMove;
    this.moveData.ease = Util.easeMove;
    this.moveData.dir = Util.getDirectionBetweenCells(this.cell, this.moveData.cell);
    this.moveData.isMoveComplete = false;
    this.moveData.isTummyMoveComplete = false;

    if (data.type == 'stairs') {
        this.stairsN++;

        var timeK = 1 - (this.stairsN * 0.15);
        //timeK = 1;
        if (timeK < 0.2) timeK = 0.2;
        if (timeK > 1) timeK = 1;
        this.moveData.ease = Phaser.Easing.Linear.None;
        this.moveData.time *= timeK;
    }

    this.moveData.time *= 1;

    this.nextCell = data.cell;
    this.nextCell.addObject(this);

    if (this.joint.visible) Util.tweenTo(this.joint, this.moveData.time, {
        x: this.cell.x,
        y: this.cell.y,
        width: 25
    }, 0, this.moveData.ease);

    if (this.groupU != null) Util.tweenTo(this.groupU, this.moveData.time, {
        x: self.nextCell.x,
        y: self.nextCell.y
    }, 0, this.moveData.ease);
    if (this.groupD != null) Util.tweenTo(this.groupD, this.moveData.time, {
        x: self.nextCell.x,
        y: self.nextCell.y
    }, 0, this.moveData.ease);
    Util.tweenTo(this.bg, this.moveData.time, {
        x: self.nextCell.x,
        y: self.nextCell.y
    }, 0, this.moveData.ease, function() {
        self.onMoveComplete(data);
    });

    if (this.next != null) {
        this.buferBg.x = this.cell.x;
        this.buferBg.y = this.cell.y;
        this.buferBg.visible = true;

        this.buferJoint.x = this.cell.x;
        this.buferJoint.y = this.cell.y;
        this.buferJoint.visible = true;
        this.buferJoint.width = 30;
        var p = Cat.Segment.getJointPosition(this.cell, this.nextCell);
        this.buferJoint.angle = p.angle;
        Util.tweenTo(this.buferJoint, this.moveData.time, {
            x: p.x,
            y: p.y,
            width: 40
        }, 0, this.moveData.ease);
    }

    this.tummySegment.move(this.nextCell, 0, 0, this.moveData.time * 1, this.moveData.ease);

    this.moveElements();
};

Cat.Segment.prototype.fallComplete = function() {
    if (this.cell == null) return;

    this.tummySegment.updateCell(this.cell, true);
};

Cat.Segment.prototype.updateTummyVisible = function() {
    if (this.cell == null) return;

    this.tummySegment.updateCell(this.cell, true);
    this.tummySegment.updateVisible();
};

Cat.Segment.prototype.onTummyMoveComplete = function() {
    //console.log(this);
};

Cat.Segment.prototype.moveElements = function() {
    if (!(this.kind == 'head' || this.kind == 'back')) return;

    var self = this;

    var time = this.moveData.time;

    var r = Util.getRotAngle(this.cell.i, this.cell.j, this.nextCell.i, this.nextCell.j, this.groupD.angle, 1000);
    Util.tweenTo(this.groupD, time, {
        angle: r + ''
    }, 0, Phaser.Easing.Quartic.Out);
    Util.tweenTo(this.groupU, time, {
        angle: r + ''
    }, 0, Phaser.Easing.Quartic.Out);

    if (this.kind == 'head' && this.moveData.type == 'normal') {
        Util.tweenTo(this.face.pivot, time / 1.2, {
            x: 7
        }, 0, Phaser.Easing.Back.Out, function() {
            Util.tweenTo(self.face.pivot, time / 1.5, {
                x: 10
            }, 0);
        });
        Util.tweenTo(this.ears.pivot, time / 2, {
            x: -12
        }, 0, Phaser.Easing.Back.Out, function() {
            Util.tweenTo(self.ears.pivot, time / 2, {
                x: -16
            }, 0);
        });
        Util.tweenTo(this.pawLeft, time / 2, {
            angle: -8
        }, 0, Phaser.Easing.Back.Out, function() {
            Util.tweenTo(self.pawLeft, time / 2, {
                angle: 0
            }, 0);
        });
        Util.tweenTo(this.pawLeft.pivot, time / 2, {
            x: 18,
            y: 37
        }, 0, Phaser.Easing.Back.Out, function() {
            Util.tweenTo(self.pawLeft.pivot, time / 2, {
                x: 15,
                y: 40
            }, 0);
        });
    }

    if (this.kind == 'back') {
        Util.tweenTo(this.pawLeft.pivot, time, {
            y: 37
        }, 0, Phaser.Easing.Linear.None, function() {
            Util.tweenTo(self.pawLeft.pivot, time * 0.6, {
                y: 40
            }, 0, Phaser.Easing.Linear.None);
        });
        Util.tweenTo(this.pawRight.pivot, time, {
            y: 37
        }, 0, Phaser.Easing.Linear.None, function() {
            Util.tweenTo(self.pawRight.pivot, time * 0.6, {
                y: 40
            }, 0, Phaser.Easing.Linear.None);
        });
        var a = this.groupD.angle + r;
        var dR = undefined;

        setTimeout(function() {
            var r = Util.getRotAngle(self.nextCell.i, self.nextCell.j, self.prev.nextCell.i, self.prev.nextCell.j, a, 1000);
            if (r != 0) dR = r;
            //console.log(a, r);
        }, time * 0.1);
        setTimeout(function() {
            if (dR != undefined) {
                Util.tweenTo(self.groupD, time * 1.8, {
                    angle: dR + ''
                }, 0, Phaser.Easing.Quartic.Out);
                Util.tweenTo(self.groupU, time * 1.8, {
                    angle: dR + ''
                }, 0, Phaser.Easing.Quartic.Out);
            }
        }, time * 0.3);
    }
};

Cat.Segment.prototype.onMoveComplete = function(data) {
    if (this.isExist && this.state == 'move') {
        this.state = 'wait';

        //console.log(this.moveData.isTummyMoveComplete);

        this.moveData = null;
        this.nextCell = null;

        this.cell.removeObject(this);
        this.cell = data.cell;
        //this.cell.addObject(this);

        if (this.kind == 'head') this.cat.cell = this.cell;

        this.cat.onSegmentMoveComplete(this);
    }
};

Cat.Segment.prototype.getSegmentPType = function() {
    if (this.next == null) return 'last';
    if (this.prev == null) return 'first';

    var aN = Util.getDirectionBetweenCells(this.cell, this.next.cell);
    var aP = Util.getDirectionBetweenCells(this.cell, this.prev.cell);

    if (aN == Util.getAntiDirection(aP)) return 'linear';
    else return 'corner';
};

Cat.Segment.getJointPosition = function(cell1, cell2) {
    if (cell1 == cell2) return {
        x: cell1.x,
        y: cell1.y
    };

    var dir = Util.getDirectionBetweenCells(cell1, cell2);
    var angle = Util.getDirectionAngle(dir);
    var vec = Util.getDirectionVec(dir);

    return {
        x: cell1.x + 30 * vec.x,
        y: cell1.y + 30 * vec.y,
        angle: angle
    };
};

Cat.Segment.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        game.tweens.removeFrom(this, true);

        this.cat.removeSegment(this);
        this.cell.removeObject(this);

        if (this.nextCell != null) this.nextCell.removeObject(this);

        //this.cat.field.layerCat.remove(this);

        if (this.face != null) this.face.destroy();
        if (this.ears != null) this.ears.destroy();
        if (this.pawLeft != null) this.pawLeft.destroy();
        if (this.pawRight != null) this.pawRight.destroy();

        if (this.tummyCircle != null) this.tummyCircle.destroy();
        if (this.tummyRectPrev != null) this.tummyRectPrev.destroy();
        if (this.tummyRectNext != null) this.tummyRectNext.destroy();
        if (this.buferTummyCircle != null) this.buferTummyCircle.destroy();
        if (this.buferTummyRect != null) this.buferTummyRect.destroy();

        if (this.groupD != null) this.groupD.destroy();
        if (this.groupU != null) this.groupU.destroy();
        this.groupD = null;
        this.groupU = null;

        this.bg.destroy();
        this.joint.destroy();
        this.buferBg.destroy();
        this.buferJoint.destroy();

        this.bg = null;
        this.joint = null;
        this.buferBg = null;
        this.buferJoint = null;

        this.cat = null;
        this.cell = null;
        this.field = null;

        if (this.prev != null) this.prev.next = null;
        if (this.next != null) this.next.prev = null;

        this.prev = null;
        this.next = null;

        App.getInstance().removeForUpdate(this.update);
    }
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//