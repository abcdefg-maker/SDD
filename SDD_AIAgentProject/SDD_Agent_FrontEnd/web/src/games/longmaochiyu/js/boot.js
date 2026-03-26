var stateBoot = {
    preload: function() {
        setupGame();

        game.load.image('logo', 'assets/logo.png');
        game.load.image('preloader_background', 'assets/preloader/background.png');
        game.load.image('preloader_bar', 'assets/preloader/preloader_bar.png');
        game.load.image('preloader_bar_over', 'assets/preloader/preloader_bar_over.png');
        game.load.image('help_rotate', 'assets/help_rotate.png');
        game.load.image('help_use_chrome', 'assets/help_use_chrome.png');

        var delay = 100;
        for (var i = 0; i < 10; i++) {
            setTimeout(resize, delay);
            delay += 100;
        }
    },

    create: function() {
        // console.log("Create: Boot");

        mainContainer = game.add.group(game.stage);

        game.state.start('load');
    },

    shutdown: function() {
        // console.log('Destroy: Boot');
    },

    update: function() {
        resize();
    }
};