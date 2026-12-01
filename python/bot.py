"""
Bot Discord Maître du Jeu D&D.
Les clés sont lues dans le fichier .env (voir .env.example).
"""
import os
import re
import asyncio

import discord
from discord.ext import commands

import moteur_mj as mj

bot = commands.Bot(command_prefix="!", intents=discord.Intents.all(), help_command=None)

SESSION_EN_COURS = {}
MODES_SALONS = {}
ETATS_COMBAT = {}


async def envoyer_long_message(cible, texte, max_chars=1900, view=None):
    if not texte: return
    morceaux = [texte[i:i+max_chars] for i in range(0, len(texte), max_chars)]
    for idx, morceau in enumerate(morceaux):
        if idx == len(morceaux) - 1 and view:
            await cible.send(morceau, view=view)
        else:
            await cible.send(morceau)


# --- UI COMPONENTS ---
class DiceView(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)

    async def roll(self, interaction: discord.Interaction, faces: int):
        val, _ = mj.lancer_des(1, faces)
        await interaction.response.send_message(f"🎲 {interaction.user.mention} a lancé un **d{faces}** et obtient : **{val}** !", ephemeral=False)

    @discord.ui.button(label="d4", style=discord.ButtonStyle.secondary, custom_id="btn_d4")
    async def d4_btn(self, interaction, button): await self.roll(interaction, 4)
    @discord.ui.button(label="d6", style=discord.ButtonStyle.secondary, custom_id="btn_d6")
    async def d6_btn(self, interaction, button): await self.roll(interaction, 6)
    @discord.ui.button(label="d8", style=discord.ButtonStyle.secondary, custom_id="btn_d8")
    async def d8_btn(self, interaction, button): await self.roll(interaction, 8)
    @discord.ui.button(label="d10", style=discord.ButtonStyle.secondary, custom_id="btn_d10")
    async def d10_btn(self, interaction, button): await self.roll(interaction, 10)
    @discord.ui.button(label="d12", style=discord.ButtonStyle.secondary, custom_id="btn_d12")
    async def d12_btn(self, interaction, button): await self.roll(interaction, 12)
    @discord.ui.button(label="d20", style=discord.ButtonStyle.primary, custom_id="btn_d20")
    async def d20_btn(self, interaction, button): await self.roll(interaction, 20)
    @discord.ui.button(label="d100", style=discord.ButtonStyle.danger, custom_id="btn_d100")
    async def d100_btn(self, interaction, button): await self.roll(interaction, 100)


class ChoixSceneView(discord.ui.View):
    def __init__(self, target_channel, texte_complet_brut, options_scenes):
        super().__init__(timeout=None)
        self.target_channel = target_channel
        self.texte_complet_brut = texte_complet_brut
        self.options_scenes = options_scenes

    async def traiter_choix(self, interaction: discord.Interaction, option_num: int):
        contenu_option = self.options_scenes.get(option_num, "") or f"Option {option_num} sélectionnée par le groupe."
        await interaction.response.edit_message(content=f"✅ **Option {option_num} sélectionnée.** Lancement de la scène sur le salon...", view=None)
        prompt_lancement = f"Le groupe a choisi l'Option {option_num} pour la scène d'introduction :\n{contenu_option}"
        await executer_tour_mj(self.target_channel, prompt_lancement, f"Lancement Scène {option_num}", interaction.user.name)

    @discord.ui.button(label="Option 1", style=discord.ButtonStyle.primary, custom_id="scene_opt_1")
    async def option_1(self, interaction, button): await self.traiter_choix(interaction, 1)
    @discord.ui.button(label="Option 2", style=discord.ButtonStyle.primary, custom_id="scene_opt_2")
    async def option_2(self, interaction, button): await self.traiter_choix(interaction, 2)
    @discord.ui.button(label="Option 3", style=discord.ButtonStyle.primary, custom_id="scene_opt_3")
    async def option_3(self, interaction, button): await self.traiter_choix(interaction, 3)


class OptionsActionAssistantView(discord.ui.View):
    def __init__(self, target_channel, options_actions):
        super().__init__(timeout=None)
        self.target_channel = target_channel
        self.options_actions = options_actions

    async def choisir(self, interaction, num):
        action_choisie = self.options_actions.get(num, f"Option {num}")
        await interaction.response.edit_message(content=f"✅ **Option {num} choisie :** *{action_choisie}*\nExécution sur le salon...", view=None)
        await executer_tour_mj(self.target_channel, f"Le groupe a choisi l'action suivante : {action_choisie}", action_choisie, interaction.user.name)

    @discord.ui.button(label="Option 1", style=discord.ButtonStyle.success, custom_id="action_opt_1")
    async def option_1(self, interaction, button): await self.choisir(interaction, 1)
    @discord.ui.button(label="Option 2", style=discord.ButtonStyle.success, custom_id="action_opt_2")
    async def option_2(self, interaction, button): await self.choisir(interaction, 2)
    @discord.ui.button(label="Option 3", style=discord.ButtonStyle.success, custom_id="action_opt_3")
    async def option_3(self, interaction, button): await self.choisir(interaction, 3)


class ValidationMJView(discord.ui.View):
    def __init__(self, target_channel, texte_total, audio_path, buffer_carte, options_actions):
        super().__init__(timeout=None)
        self.target_channel = target_channel
        self.texte_total = texte_total
        self.audio_path = audio_path
        self.buffer_carte = buffer_carte
        self.options_actions = options_actions

    @discord.ui.button(label="Approuver & Envoyer au Salon", style=discord.ButtonStyle.primary, custom_id="mj_approve")
    async def approve_btn(self, interaction, button):
        view_actions = OptionsActionAssistantView(self.target_channel, self.options_actions) if self.options_actions else None
        options_texte_resume = "\n".join([f"**Option {k}:** {v}" for k, v in self.options_actions.items()])
        approval_msg = f"✅ **Validé et déployé sur le salon.**\n\n📌 **Options d'actions proposées au groupe :**\n{options_texte_resume}"
        await interaction.response.edit_message(content=approval_msg, view=view_actions)

        await envoyer_long_message(self.target_channel, self.texte_total)
        if self.audio_path and os.path.exists(self.audio_path):
            await self.target_channel.send(file=discord.File(self.audio_path))
        if self.buffer_carte:
            self.buffer_carte.seek(0)
            await self.target_channel.send("🗺️ **Situation tactique :**", file=discord.File(self.buffer_carte, filename="carte_actuelle.jpg"))

    @discord.ui.button(label="Rejeter", style=discord.ButtonStyle.danger, custom_id="mj_reject")
    async def reject_btn(self, interaction, button):
        await interaction.response.edit_message(content="❌ **Rejeté.** Vous pouvez demander des précisions via `!continuer`.", view=None)


@bot.event
async def on_ready():
    print(f"Le bot {bot.user} est connecté !")


async def executer_tour_mj(channel, prompt_complet, action_joueur="", author_name="Groupe"):
    loop = asyncio.get_running_loop()
    mode_actuel = MODES_SALONS.get(channel.id, "complet")
    etat = ETATS_COMBAT.get(channel.id, "Aucun combat en cours.")

    res = await loop.run_in_executor(None, lambda: mj.jouer_tour(
        prompt_complet, action_joueur, author_name, mode_actuel, etat))
    ETATS_COMBAT[channel.id] = res["etat_combat"]

    if mode_actuel == "complet":
        for msg in res["notifications"]:
            await channel.send(msg)

    if mode_actuel == "assistant":
        try:
            guild = getattr(channel, "guild", None)
            member = discord.utils.get(guild.members, name=author_name) if guild else None
            if not member and hasattr(channel, "recipient"):
                member = channel.recipient
            view_validation = ValidationMJView(channel, res["texte_total"], res["audio_path"], res["carte"], res["options"])
            dm_msg = (f"🛡️ **[Assistant MJ - Privé]** Action proposée pour *{channel.name}*.\n\n"
                      f"**Conseils Tactiques :**\n{res['conseils']}\n\n**Aperçu du texte :**\n{res['texte_total'][:800]}...")
            if member:
                await envoyer_long_message(member, dm_msg, view=view_validation)
            await channel.send("⌛ *Le Maître du Jeu réfléchit à la situation...* (Validation DM en attente)")
        except Exception as dm_err:
            print(f"Erreur MP MJ : {dm_err}")
            await channel.send("❌ Impossible d'envoyer le MP au MJ.")
    else:
        await envoyer_long_message(channel, res["texte_total"])
        if res["audio_path"]:
            try: await channel.send(file=discord.File(res["audio_path"]))
            except Exception: pass
        if res["carte"]:
            await channel.send("🗺️ **Situation tactique :**", file=discord.File(res["carte"], filename="carte_actuelle.jpg"))


# --- COMMANDES ---
@bot.command(name="jet")
async def jet(ctx, *, expression: str = ""):
    if not expression:
        await ctx.send("🎲 Choisissez votre dé ou utilisez `!jet 1d20+5` :", view=DiceView())
        return
    match = re.match(r'(\d*)d(\d+)([\+\-]\d+)?', expression.replace(" ", ""))
    if not match:
        await ctx.send("❌ Format invalide. Exemple : `!jet 1d20+5`")
        return
    nb_de = int(match.group(1)) if match.group(1) else 1
    faces = int(match.group(2))
    mod = int(match.group(3)) if match.group(3) else 0
    total, lancers = mj.lancer_des(nb_de, faces, mod)
    await ctx.send(f"🎲 **Jet de {expression}** par {ctx.author.mention} :\nRésultat : **{total}** *(Dés: {lancers} Mod: {mod:+d})*")


@bot.command(name="nouvelle_campagne")
async def nouvelle_campagne(ctx, nb_joueurs: int = 1, heures: int = 1, mode: str = "complet"):
    MODES_SALONS[ctx.channel.id] = mode
    loop = asyncio.get_running_loop()
    texte_brut = await loop.run_in_executor(None, lambda: mj.demander_ia(mj.prompt_nouvelle_campagne()))
    SESSION_EN_COURS[ctx.channel.id] = {"nb_joueurs": nb_joueurs, "heures": heures, "texte_chapitres": texte_brut}

    view_choix = ChoixSceneView(ctx.channel, texte_brut, mj.decouper_options_chapitres(texte_brut))

    if mode == "assistant":
        try:
            dm_msg = f"🛡️ **[Assistant MJ - Choix de l'Introduction]**\nVoici 3 options d'aventure générées pour le salon *{ctx.channel.name}*. Clique sur un bouton pour lancer ton choix :\n\n{texte_brut}"
            await envoyer_long_message(ctx.author, dm_msg, view=view_choix)
            await ctx.send("🎮 **Mode Assistant actif.** Le MJ examine les options d'introduction en message privé...")
        except Exception as e:
            print(f"Erreur d'envoi MP choix de scène : {e}")
            await ctx.send(f"🎮 **Mode Assistant actif** (Erreur d'envoi en MP au MJ, affichage public):\n{texte_brut}", view=view_choix)
    else:
        message_complet = (
            "🎲 **Mode Complet activé : Choix de l'Introduction**\n\n"
            f"{texte_brut}\n\n"
            "**Aventuriers, votre destin est entre vos mains ! Cliquez sur un bouton ci-dessous pour choisir votre chapitre d'aventure.**"
        )
        await envoyer_long_message(ctx, message_complet, view=view_choix)


@bot.command(name="choisir")
async def choisir(ctx, choix: int = 1):
    await executer_tour_mj(ctx.channel, f"Le groupe a choisi l'Option {choix}.", f"Choix {choix}", ctx.author.name)


@bot.command(name="continuer")
async def continuer(ctx, *, action: str = ""):
    await executer_tour_mj(ctx.channel, mj.prompt_continuer(action), action, ctx.author.name)


if __name__ == "__main__":
    if not mj.DISCORD_TOKEN:
        raise SystemExit("DISCORD_TOKEN manquant : copie .env.example en .env (à la racine du projet) et remplis tes clés.")
    bot.run(mj.DISCORD_TOKEN)
