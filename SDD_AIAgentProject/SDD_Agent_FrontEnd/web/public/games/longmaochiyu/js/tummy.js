//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var TummyChain = function(layer) {
    this.layer = layer;

    this.isExist = true;

    this.segments = [];
};

TummyChain.prototype.addSegment = function(segment, i) {
    var n = this.segments.indexOf(segment);
    if (n == -1) {
        if (i == undefined) this.segments.push(segment);
        else this.segments.splice(i, 0, segment);

        this.reconnectChain();

        return this.segments.indexOf(segment);
    }

    return -1;
};

TummyChain.prototype.removeSegment = function(segment) {
    var n = this.segments.indexOf(segment);
    if (n != -1) {
        this.segments.splice(n, 1);
    }

    this.reconnectChain();
};

TummyChain.prototype.reconnectChain = function() {
    for (var i = 0; i < this.segments.length; i++) {
        var next = (i < this.segments.length - 1) ? this.segments[i + 1] : null;
        var prev = (i > 0) ? this.segments[i - 1] : null;
        this.segments[i].reconnect(prev, next, i);
    }
};

TummyChain.prototype.requestUpdateAllVisible = function() {
    this.isRequestUpdateAllVisible = true;
};

TummyChain.prototype.update = function() {
    if (this.isRequestUpdateAllVisible) {
        this.isRequestUpdateAllVisible = false;
        for (var i = 0; i < this.segments.length; i++) this.segments[i].updateVisible();
    }
};

TummyChain.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        this.layer = null;

        while (this.segments.length > 0) {
            var segment = this.segments[0];
            this.segments.splice(0, 1);
            segment.destroy();
        }
        this.segments = null;
    }
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var TummyChainSegment = function(chain, cell, sX, sY, n, catSegment) {
    //console.log('TummyChainSegment: Create!');

    this.x = 0;
    this.y = 0;

    this.sX = sX;
    this.sY = sY;
    this.shiftPoint = new Phaser.Point(sX, sY);

    this.isExist = true;

    this.chain = chain;

    this.catSegment = catSegment;

    this.next = null;
    this.prev = null;

    this.spriteCircle = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_circle');
    this.chain.layer.add(this.spriteCircle);
    this.spriteCircle.anchor.setTo(0.5);

    this.spriteRect = game.add.sprite(0, 0, 'texture_atlas', 'cat_1/tummy_rect');
    this.chain.layer.add(this.spriteRect);
    this.spriteRect.pivot.y = 25 / 2;
    this.spriteRect.visible = false;

    this.moveData = null;
    this.bufferSegment = null;

    this.updateCell(cell, true);

    this.n = this.chain.addSegment(this, n);

    this.tween = null;

    //this.updateVisible();
};

TummyChainSegment.prototype.reconnect = function(prev, next, n) {
    //console.log('TummyChainSegment: Reconnect -', n);

    this.prev = prev;
    this.next = next;
    this.n = n;

    this.updateVisible();

    //console.log(this.cell, n);
};

TummyChainSegment.prototype.updateCell = function(cell, isSetS) {
    this.cell = cell;


    var p = {
        x: 0,
        y: 0
    };
    if (isSetS) {
        var nextCell = (this.next != null) ? this.next.cell : null;
        if (nextCell != null && nextCell == cell) nextCell = (this.next.next != null) ? this.next.next.cell : null;

        p = this.getShift(this.cell, nextCell);
    }

    this.x = cell.x + p.x;
    this.y = cell.y + p.y;

    //this.updateVisible();

    //if(this.prev != null) this.prev.updateVisible(this.prev.cell, true);
};

TummyChainSegment.prototype.getShift = function(cell, nextCell) {
    var sX = 0;
    var sY = 0;

    if (nextCell != null && (this.sX != 0 || this.sY != 0)) {
        var angle = Util.angle(cell.x, cell.y, nextCell.x, nextCell.y) * Util.TO_DEGREES;
        var p = Phaser.Point.rotate(new Phaser.Point(this.sX, this.sY), 0, 0, angle, true);
        sX = p.x;
        sY = p.y;
    }

    return {
        x: sX,
        y: sY
    };
};

TummyChainSegment.prototype.updateVisible = function() {
    this.spriteCircle.x = this.x;
    this.spriteCircle.y = this.y;

    this.spriteCircle.bringToTop();

    if (this.next != null) {
        this.spriteRect.visible = true;
        this.spriteRect.bringToTop();
        this.spriteRect.x = this.x;
        this.spriteRect.y = this.y;

        var angle = Util.angle(this.x, this.y, this.next.x, this.next.y) * Util.TO_DEGREES;
        var distance = Util.distance(this.x, this.y, this.next.x, this.next.y);

        this.spriteRect.angle = angle;
        this.spriteRect.width = distance;

        //console.log(this.n, this.next.n);
    } else this.spriteRect.visible = false;
};

TummyChainSegment.prototype.move = function(cell, x, y, time, ease) {
    var self = this;

    if (this.moveData != null) this.onMoveComplete();

    if (x == undefined) x = 0;
    if (y == undefined) y = 0;

    var p = this.getShift(cell, this.cell);
    this.moveData = {
        cell: cell,
        x: cell.x + p.x,
        y: cell.y + p.y,
        time: time
    };

    // var tween = Util.tweenTo(this, time, {x:this.moveData.x, y:this.moveData.y}, 0, Util.easeMove, function()
    // {
    // 	self.onMoveComplete();
    // });
    // tween.onUpdateCallback(onUpdate, this);	

    //if(this.bufferSegment != null) console.log(this.bufferSegment.prev == this);

    var dir1 = '';
    if (this.next != null) dir1 = Util.getDirectionBetweenCells(this.cell, this.next.cell);
    var dir2 = Util.getDirectionBetweenCells(cell, this.cell);

    if (dir1 != '' && dir1 != dir2 && (this.sX != 0 || this.sY != 0)) {
        //this.bufferSegment = new TummyChainSegment(this.chain, this.cell, this.sX, this.sY, this.chain.segments.indexOf(this)+1);

        //Util.tweenTo(this.bufferSegment, time/3, {x:this.cell.x, y:this.cell.y}, 0, Util.easeMove);

        this.tween = Util.tweenTo(this, time * 0.1, {
            x: this.cell.x,
            y: this.cell.y
        }, 0, Phaser.Easing.Linear.None, function() {
            self.bufferSegment = new TummyChainSegment(self.chain, self.cell, 0, 0, self.chain.segments.indexOf(self) + 1);

            self.tween = Util.tweenTo(self, time * 0.9, {
                x: self.moveData.x,
                y: self.moveData.y
            }, 0, ease, function() {
                self.onMoveComplete();
            });
            self.tween.onUpdateCallback(onUpdate, self);
        });
        this.tween.onUpdateCallback(onUpdate, this);
    } else if (dir1 != '' && dir1 != dir2) {
        this.bufferSegment = new TummyChainSegment(this.chain, this.cell, 0, 0, this.chain.segments.indexOf(this) + 1);

        this.tween = Util.tweenTo(this, time, {
            x: this.moveData.x,
            y: this.moveData.y
        }, 0, ease, function() {
            self.onMoveComplete();
        });
        this.tween.onUpdateCallback(onUpdate, this);
    } else {
        this.tween = Util.tweenTo(this, time, {
            x: this.moveData.x,
            y: this.moveData.y
        }, 0, ease, function() {
            self.onMoveComplete();
        });
        this.tween.onUpdateCallback(onUpdate, this);
    }


    // else
    // {
    // 	var d1 = Util.distance(this.x, this.y, this.cell.x, this.cell.y);
    // 	var d2 = Util.distance(this.cell.x, this.cell.y, p.x, p.y);
    // 	var dS = d1 + d2;
    // 	var t1 = d1 / dS * time*0.5;
    // 	var t2 = d2 / dS * time*1.5;

    // 	var tween = Util.tweenTo(this, t1, {x:this.cell.x, y:this.cell.y}, 0, Phaser.Easing.Linear.None, function()
    // 	{
    // 		self.bufferSegment = new TummyChainSegment(self.chain, self.cell, 0, 0, self.chain.segments.indexOf(self)+1);
    // 		self.bufferSegment.x = self.cell.x;
    // 		self.bufferSegment.y = self.cell.y;

    // 		self.x = self.cell.x;
    // 		self.y = self.cell.y;

    // 		tween = Util.tweenTo(self, t2, {x:p.x, y:p.y}, 0, Phaser.Easing.Cubic.Out, function()
    // 		{
    // 		 	self.onMoveComplete();
    // 		});
    // 		tween.onUpdateCallback(onUpdate, self);	
    // 	});
    // 	tween.onUpdateCallback(onUpdate, this);	
    // }


    function onUpdate() {
        if (this.isExist) this.chain.requestUpdateAllVisible();
    };
}

TummyChainSegment.prototype.createBuferSegment = function(sX, sY) {
    if (this.next != null) {
        this.bufferSegment = new TummyChainSegment(this.chain, this.cell, sX, sY, this.chain.segments.indexOf(this) + 1);
    }
};

TummyChainSegment.prototype.onMoveUpdate = function() {
    this.updateVisible();
};

TummyChainSegment.prototype.onMoveComplete = function() {
    if (!this.isExist) return;
    //console.log('TummyChainSegment: MoveComplete!', this.moveData.cell);

    if (this.bufferSegment != null) this.bufferSegment.destroy();
    this.bufferSegment = null;

    if (this.tween != null) game.tweens.remove(this.tween);
    this.tween = null;

    if (this.moveData == null) return;

    this.updateCell(this.moveData.cell, true);

    this.catSegment.onTummyMoveComplete();

    this.moveData = null;
};

TummyChainSegment.prototype.destroy = function() {
    if (!this.isExist) return;

    this.isExist = false;
    this.spriteCircle.destroy();
    this.spriteCircle = null;

    this.spriteRect.destroy();
    this.spriteRect = null;

    this.chain.removeSegment(this);
    this.chain = null;

    if (this.bufferSegment != null) this.bufferSegment.destroy();
    this.bufferSegment = null;

    this.prev = null;

    this.moveData = null;

    this.next = null;

    this.catSegment = null;
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//