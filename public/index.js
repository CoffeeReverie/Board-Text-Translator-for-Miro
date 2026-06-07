async function init() {
  if (!window.miro?.board?.ui) {
    return;
  }

  await miro.board.ui.on('icon:click', async () => {
    const canOpenPanel = typeof miro.board.ui.canOpenPanel === 'function'
      ? await miro.board.ui.canOpenPanel()
      : true;

    if (canOpenPanel) {
      await miro.board.ui.openPanel({
        url: 'panel.html'
      });
    }
  });
}

init();
