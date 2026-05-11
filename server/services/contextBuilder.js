const { buildSystemPrompt } = require('../prompts/systemPrompt');

function buildTurnPrompt({ characters, gameStates, campaign, recentTurns, playerAction, combatResult }) {
  const outline = campaign.outline ? JSON.parse(campaign.outline) : null;

  const sections = [
    buildSystemPrompt(characters),
    '---',
    '## CHARACTER SHEETS',
  ];

  characters.forEach(c => {
    const state = gameStates[c.id];
    const inventory = JSON.parse(state.inventory);
    sections.push(
      `### ${c.name} (ID: ${c.id})`,
      `Gender: ${c.gender} | Age: ${c.age}`,
      `Description: ${c.description || 'No description.'}`,
      `Level: ${state.level} | XP: ${state.xp} | HP: ${state.health}/${state.max_health}`,
      `Gold: ${state.gold}g | STR: ${state.strength} | MAG: ${state.magic}`,
      `Inventory: ${inventory.length ? inventory.map(i => i.name).join(', ') : 'Empty'}`,
      `Status: ${c.is_alive ? 'Alive' : 'Dead'}`,
      ''
    );
  });

  sections.push('---');

  if (outline) {
    sections.push(
      '## CAMPAIGN',
      `Title: ${outline.title}`,
      `Hook: ${outline.hook}`,
      ...outline.acts.map(a => `Act ${a.number} — ${a.title}: ${a.summary}`),
      `Current Progress: ${campaign.current_scene ? JSON.parse(campaign.current_scene).campaignProgress || 'Beginning of Act 1' : 'Beginning of Act 1'}`,
      '---'
    );
  }

  if (campaign.rolling_summary) {
    sections.push('## STORY SO FAR', campaign.rolling_summary, '---');
  }

  if (recentTurns.length > 0) {
    sections.push('## RECENT TURNS');
    [...recentTurns].reverse().forEach(t => {
      sections.push(`Turn ${t.turn_number}: Party action: "${t.player_action}"`);
      sections.push(`Narrative: ${t.narrative}`, '');
    });
    sections.push('---');
  }

  sections.push('## CURRENT ACTION', `The party does: "${playerAction}"`);

  if (combatResult) {
    const outcome = combatResult.isCritical ? 'CRITICAL HIT' : combatResult.isFumble ? 'CRITICAL MISS' : combatResult.success ? 'SUCCESS' : 'FAILURE';
    sections.push(
      `Dice roll: ${outcome} (rolled ${combatResult.roll} + ${combatResult.modifier} = ${combatResult.total} vs difficulty ${combatResult.difficulty})`,
      'Narrate this outcome naturally without mentioning numbers.'
    );
  }

  sections.push('', 'Respond with the JSON schema defined above. No text outside the JSON object.');
  return sections.join('\n');
}

module.exports = { buildTurnPrompt };
