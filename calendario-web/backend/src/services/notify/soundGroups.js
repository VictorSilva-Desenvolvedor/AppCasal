// Grupos de som (costuras.md, "Grupos de som"). No Android cada grupo é um
// canal com o mesmo nome, criado pelas telas (frontend/src/lib/notifyChannels.js);
// os nomes precisam bater dos dois lados. No navegador não dá para escolher
// som: os grupos sem som usam a opção "silencioso" do aviso.
//
// O som de um canal Android não pode ser mudado pelo app depois de criado:
// mudar o que toca é escolher em que grupo o aviso sai (ajustes-de-avisos).
const SOUND_GROUPS = {
  atencao: { sound: true },
  casal: { sound: true },
  conversa: { sound: false },
  sistema: { sound: false },
};

// Quem não diz o grupo continua tocando, como todo aviso tocava antes.
const DEFAULT_SOUND_GROUP = 'atencao';

function resolveSoundGroup(group) {
  return Object.prototype.hasOwnProperty.call(SOUND_GROUPS, group) ? group : DEFAULT_SOUND_GROUP;
}

function hasSound(group) {
  return SOUND_GROUPS[resolveSoundGroup(group)].sound;
}

module.exports = { SOUND_GROUPS, DEFAULT_SOUND_GROUP, resolveSoundGroup, hasSound };
