var api;
GameAPI.loadAPI(function(apiInstance) {
    api = apiInstance;
    //if (window.console && window.console.log) console.log('GameAPI version ' + api.version + ' loaded!');
    api.actionMoreGames = apiInstance.Branding.getLink('more_games').action;
    //api.logoData = apiInstance.Branding.getLogo();
    startGame();
});

var isGlobalPause = false;
var pauseGame = function() {
    //console.log('Pause!');
    isGlobalPause = true;
    //console.log('Pause! GlobalPause: ' + isGlobalPause);
    game.paused = true;

    var app = App.getInstance();

    app.setMuteAll(true);
    app.level.freeze();

    //App.getInstance().getWindow('window_pause').goShow('show_center');
};

var resumeGame = function(data) {
    //console.log('Resume! GlobalPause: ' + isGlobalPause);

    if (isGlobalPause) {
        isGlobalPause = false;
        game.paused = false;

        App.getInstance().setMuteAll(false);
    }
    App.getInstance().level.unfreeze();
    //App.getInstance().getWindow('window_pause').goHide('hide_center');
};

//startGame();