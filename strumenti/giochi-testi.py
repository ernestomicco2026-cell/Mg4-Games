# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
# Nomi e descrizioni dei giochi in 8 lingue (it, en, es, de, fr, pl, tr, pt).
# Scrive i campi "nomi" e "descrizioni" in ogni game.json (catalogo e giochi inclusi nell'app):
#   python3 strumenti/giochi-testi.py
# "nome" e "descrizione" restano in italiano per le versioni vecchie dell'app, che non leggono i campi nuovi.
import json, os

L = ["it", "en", "es", "de", "fr", "pl", "tr", "pt"]

G = {
 "arena": (
  ["Arena", "Arena", "Arena", "Arena", "Arène", "Arena", "Arena", "Arena"],
  ["Sfida 1 contro 1 con potenziamenti", "1 versus 1 duel with power-ups", "Duelo 1 contra 1 con potenciadores", "1-gegen-1-Duell mit Power-ups",
   "Duel 1 contre 1 avec bonus", "Pojedynek 1 na 1 z ulepszeniami", "Güçlendirmeli 1'e 1 düello", "Duelo 1 contra 1 com bónus"]),
 "banco-grafica": (
  ["Banco grafica", "Graphics bench", "Banco gráfico", "Grafik-Test", "Banc graphique", "Test grafiki", "Grafik testi", "Banco gráfico"],
  ["Prova fino a dove si spinge la grafica 3D sull'auto: 12 livelli, FPS e livello consigliato",
   "Tests how far 3D graphics can go on the car: 12 levels, FPS and recommended level",
   "Prueba hasta dónde llegan los gráficos 3D en el coche: 12 niveles, FPS y nivel recomendado",
   "Testet, wie weit 3D-Grafik im Auto geht: 12 Stufen, FPS und empfohlene Stufe",
   "Teste jusqu'où va la 3D dans la voiture : 12 niveaux, FPS et niveau conseillé",
   "Sprawdza, jak daleko sięga grafika 3D w aucie: 12 poziomów, FPS i zalecany poziom",
   "Araçta 3B grafiğin nereye kadar gittiğini test eder: 12 seviye, FPS ve önerilen seviye",
   "Testa até onde vai o 3D no carro: 12 níveis, FPS e nível recomendado"]),
 "prova-pad": (
  ["Prova pad", "Pad test", "Prueba de mandos", "Controller-Test", "Test des manettes", "Test pada", "Oyun kolu testi", "Teste de comandos"],
  ["Controlla tasti e stick dei pad", "Check pad buttons and sticks", "Comprueba botones y palancas de los mandos", "Prüft Tasten und Sticks der Controller",
   "Vérifie les touches et les sticks des manettes", "Sprawdź przyciski i gałki padów", "Oyun kolu tuşlarını ve çubuklarını kontrol et", "Verifica botões e manípulos dos comandos"]),
 "kart-elettrico": (
  ["Kart elettrico", "Electric kart", "Kart eléctrico", "Elektro-Kart", "Kart électrique", "Elektryczny gokart", "Elektrikli kart", "Kart elétrico"],
  ["Gara arcade 3D su tre piste, fino a 4 giocatori a schermo diviso. Serve una WebView aggiornata",
   "Arcade 3D racing on three tracks, up to 4 players in split screen. Needs an updated WebView",
   "Carreras arcade 3D en tres circuitos, hasta 4 jugadores en pantalla dividida. Necesita una WebView actualizada",
   "3D-Arcade-Rennen auf drei Strecken, bis zu 4 Spieler im geteilten Bildschirm. Benötigt eine aktuelle WebView",
   "Course arcade 3D sur trois circuits, jusqu'à 4 joueurs en écran partagé. Nécessite une WebView à jour",
   "Wyścigi 3D arcade na trzech torach, do 4 graczy na podzielonym ekranie. Wymaga aktualnego WebView",
   "Üç pistte 3B arcade yarış, bölünmüş ekranda 4 oyuncuya kadar. Güncel bir WebView gerekir",
   "Corridas arcade 3D em três pistas, até 4 jogadores em ecrã dividido. Precisa de uma WebView atualizada"]),
 "arena-laser": (
  ["Arena laser", "Laser arena", "Arena láser", "Laser-Arena", "Arène laser", "Arena laserowa", "Lazer arenası", "Arena laser"],
  ["Laser game 3D in prima persona contro i bot, anche in due a schermo diviso. Serve una WebView aggiornata",
   "First person 3D laser tag against bots, two players in split screen too. Needs an updated WebView",
   "Láser tag 3D en primera persona contra bots, también para dos en pantalla dividida. Necesita una WebView actualizada",
   "3D-Lasertag in der Ich-Perspektive gegen Bots, auch zu zweit im geteilten Bildschirm. Benötigt eine aktuelle WebView",
   "Laser game 3D à la première personne contre des bots, à deux aussi en écran partagé. Nécessite une WebView à jour",
   "Laser tag 3D z perspektywy pierwszej osoby przeciw botom, także we dwoje na podzielonym ekranie. Wymaga aktualnego WebView",
   "Botlara karşı birinci şahıs 3B lazer oyunu, bölünmüş ekranda iki kişilik de. Güncel bir WebView gerekir",
   "Laser tag 3D na primeira pessoa contra bots, também a dois em ecrã dividido. Precisa de uma WebView atualizada"]),
 "quiz-ai": (
  ["Quiz AI", "AI Quiz", "Quiz IA", "KI-Quiz", "Quiz IA", "Quiz AI", "YZ Bilgi Yarışması", "Quiz IA"],
  ["Domande sempre nuove create dall'intelligenza artificiale, da 1 a 4 giocatori",
   "Always new questions written by artificial intelligence, 1 to 4 players",
   "Preguntas siempre nuevas creadas por la inteligencia artificial, de 1 a 4 jugadores",
   "Immer neue Fragen von der künstlichen Intelligenz, 1 bis 4 Spieler",
   "Des questions toujours nouvelles créées par l'intelligence artificielle, de 1 à 4 joueurs",
   "Zawsze nowe pytania tworzone przez sztuczną inteligencję, od 1 do 4 graczy",
   "Yapay zekânın hazırladığı hep yeni sorular, 1-4 oyuncu",
   "Perguntas sempre novas criadas pela inteligência artificial, de 1 a 4 jogadores"]),
 "avventura-ai": (
  ["Avventura illustrata", "Illustrated adventure", "Aventura ilustrada", "Illustriertes Abenteuer", "Aventure illustrée", "Ilustrowana przygoda",
   "Resimli macera", "Aventura ilustrada"],
  ["Una storia a bivi scritta e disegnata dall'intelligenza artificiale: scegli tu come va avanti",
   "A branching story written and drawn by artificial intelligence: you choose how it goes on",
   "Una historia con decisiones escrita y dibujada por la inteligencia artificial: tú eliges cómo sigue",
   "Eine verzweigte Geschichte, geschrieben und gezeichnet von der künstlichen Intelligenz: Du entscheidest, wie es weitergeht",
   "Une histoire à embranchements écrite et dessinée par l'intelligence artificielle : à vous de choisir la suite",
   "Historia z wyborami pisana i rysowana przez sztuczną inteligencję: ty decydujesz, co dalej",
   "Yapay zekânın yazıp çizdiği dallanan bir hikâye: nasıl devam edeceğini sen seç",
   "Uma história com escolhas escrita e desenhada pela inteligência artificial: tu escolhes como continua"]),
 "tank-combat": (
  ["Tank Combat"] * 8,
  ["Carri armati a ondate", "Tanks in waves", "Tanques en oleadas", "Panzer in Wellen", "Chars d'assaut par vagues", "Czołgi falami", "Dalgalar hâlinde tanklar",
   "Tanques em vagas"]),
 "gem-fighter": (
  ["Gem Fighter"] * 8,
  ["Sfida di gemme, anche in due", "Gem duel, two players too", "Duelo de gemas, también para dos", "Edelstein-Duell, auch zu zweit", "Duel de gemmes, à deux aussi",
   "Pojedynek klejnotów, także we dwoje", "Mücevher düellosu, iki kişilik de", "Duelo de gemas, também a dois"]),
 "emoji-survivors": (
  ["Emoji Survivors"] * 8,
  ["Sopravvivi alle ondate", "Survive the waves", "Sobrevive a las oleadas", "Überlebe die Wellen", "Survivez aux vagues", "Przetrwaj fale", "Dalgalardan sağ çık",
   "Sobrevive às vagas"]),
 "snake": (
  ["Snake"] * 8,
  ["Il serpente, anche contro il computer", "The snake, also against the computer", "La serpiente, también contra el ordenador", "Die Schlange, auch gegen den Computer",
   "Le serpent, aussi contre l'ordinateur", "Wąż, także przeciw komputerowi", "Yılan, bilgisayara karşı da", "A cobra, também contra o computador"]),
 "scacchi": (
  ["Scacchi", "Chess", "Ajedrez", "Schach", "Échecs", "Szachy", "Satranç", "Xadrez"],
  ["Contro il computer o in due · col tocco", "Against the computer or two players · touch", "Contra el ordenador o para dos · táctil", "Gegen den Computer oder zu zweit · Touch",
   "Contre l'ordinateur ou à deux · tactile", "Przeciw komputerowi lub we dwoje · dotyk", "Bilgisayara karşı veya iki kişi · dokunmatik", "Contra o computador ou a dois · toque"]),
 "carte-italiane": (
  ["Carte italiane", "Italian cards", "Cartas italianas", "Italienische Karten", "Cartes italiennes", "Karty włoskie", "İtalyan kartları", "Cartas italianas"],
  ["Scopa e Briscola contro il computer, con carte disegnate apposta", "Scopa and Briscola against the computer, with specially drawn cards",
   "Escoba y Brisca contra el ordenador, con cartas dibujadas a propósito", "Scopa und Briscola gegen den Computer, mit eigens gezeichneten Karten",
   "Scopa et Briscola contre l'ordinateur, avec des cartes dessinées pour l'occasion", "Scopa i Briscola przeciw komputerowi, z ręcznie rysowanymi kartami",
   "Özel çizilmiş kartlarla bilgisayara karşı Scopa ve Briscola", "Scopa e Bisca contra o computador, com cartas desenhadas de propósito"]),
 "air-hockey": (
  ["Air hockey", "Air hockey", "Air hockey", "Air hockey", "Air hockey", "Air hockey", "Air hockey", "Air hockey"],
  ["Sfida 1 contro 1 sul tavolo ad aria, contro il computer o in due", "1 versus 1 on the air table, against the computer or two players", "Duelo 1 contra 1 en la mesa de aire, contra el ordenador o a dos", "1 gegen 1 am Airhockey-Tisch, gegen den Computer oder zu zweit", "Duel 1 contre 1 sur la table à air, contre l'ordinateur ou à deux", "Pojedynek 1 na 1 na stole powietrznym, z komputerem lub we dwoje", "Hava masasında 1'e 1, bilgisayara karşı veya iki kişi", "Duelo 1 contra 1 na mesa de ar, contra o computador ou a dois"]),
 "mattoncini": (
  ["Mattoncini", "Bricks", "Ladrillos", "Mauerbrecher", "Briques", "Cegiełki", "Tuğlalar", "Tijolos"],
  ["Abbatti i mattoni con la pallina: livelli, bonus e record", "Knock down the bricks with the ball: levels, power-ups and high score", "Derriba los ladrillos con la pelota: niveles, bonus y récord", "Räume die Steine mit dem Ball ab: Stufen, Boni und Rekord", "Cassez les briques avec la balle : niveaux, bonus et record", "Zbijaj cegły piłką: poziomy, bonusy i rekord", "Topla tuğlaları yık: seviyeler, bonuslar ve rekor", "Derruba os tijolos com a bola: níveis, bónus e recorde"]),
 "blocchi": (
  ["Blocchi", "Blocks", "Bloques", "Blöcke", "Blocs", "Klocki", "Bloklar", "Blocos"],
  ["Incastra i pezzi che cadono e completa le righe, anche in sfida a due", "Fit the falling pieces and clear lines, also as a two-player duel", "Encaja las piezas que caen y completa líneas, también en duelo a dos", "Fallende Teile einpassen und Reihen füllen, auch im Duell zu zweit", "Emboîtez les pièces qui tombent et complétez les lignes, aussi en duel", "Układaj spadające klocki i zbijaj linie, także we dwoje", "Düşen parçaları yerleştir, sıraları tamamla; iki kişilik düello da var", "Encaixa as peças que caem e completa linhas, também em duelo"]),
 "solitario": (
  ["Solitario", "Solitaire", "Solitario", "Solitär", "Solitaire", "Pasjans", "Solitaire", "Paciência"],
  ["Il solitario classico con il pad, pescando una o tre carte", "Classic solitaire with the gamepad, drawing one or three cards", "El solitario clásico con el mando, robando una o tres cartas", "Klassisches Solitär mit dem Gamepad, eine oder drei Karten ziehen", "Le solitaire classique à la manette, pioche d'une ou trois cartes", "Klasyczny pasjans na pada, dobieranie jednej lub trzech kart", "Oyun koluyla klasik solitaire, bir veya üç kart çekerek", "A paciência clássica com o comando, tirando uma ou três cartas"]),
 "sudoku": (
  ["Sudoku", "Sudoku", "Sudoku", "Sudoku", "Sudoku", "Sudoku", "Sudoku", "Sudoku"],
  ["Schemi sempre nuovi con una sola soluzione, in tre livelli", "Always new puzzles with a single solution, three levels", "Tableros siempre nuevos con una única solución, tres niveles", "Immer neue Rätsel mit genau einer Lösung, drei Stufen", "Des grilles toujours nouvelles à solution unique, trois niveaux", "Zawsze nowe plansze z jednym rozwiązaniem, trzy poziomy", "Tek çözümlü hep yeni bulmacalar, üç seviye", "Grelhas sempre novas com uma só solução, três níveis"]),
 "arena-bombe": (
  ["Arena delle bombe", "Bomb arena", "Arena de bombas", "Bomben-Arena", "Arène à bombes", "Arena bomb", "Bomba arenası", "Arena das bombas"],
  ["Bombe, casse e bonus: resta l'ultimo in piedi, fino a 4 giocatori più il computer", "Bombs, crates and power-ups: be the last one standing, up to 4 players plus computer", "Bombas, cajas y bonus: sé el último en pie, hasta 4 jugadores más el ordenador", "Bomben, Kisten und Boni: bleib als Letzter stehen, bis zu 4 Spieler plus Computer", "Bombes, caisses et bonus : restez le dernier debout, jusqu'à 4 joueurs plus l'ordinateur", "Bomby, skrzynie i bonusy: przetrwaj do końca, do 4 graczy i komputer", "Bombalar, sandıklar ve bonuslar: ayakta kalan son kişi ol, 4 oyuncu ve bilgisayar", "Bombas, caixas e bónus: sê o último de pé, até 4 jogadores mais o computador"]),
 "party": (
  ["Party", "Party", "Fiesta", "Party", "Party", "Impreza", "Parti", "Festa"],
  ["Minigiochi veloci uno dopo l'altro e classifica finale, fino a 4 giocatori", "Quick minigames one after another and a final ranking, up to 4 players", "Minijuegos rápidos uno tras otro y clasificación final, hasta 4 jugadores", "Schnelle Minispiele nacheinander und eine Endwertung, bis zu 4 Spieler", "Mini-jeux rapides à la suite et classement final, jusqu'à 4 joueurs", "Szybkie minigry jedna po drugiej i ranking końcowy, do 4 graczy", "Arka arkaya hızlı mini oyunlar ve final sıralaması, 4 oyuncuya kadar", "Minijogos rápidos seguidos e classificação final, até 4 jogadores"]),
 "flipper": (
  ["Flipper", "Pinball", "Pinball", "Flipper", "Flipper", "Pinball", "Langırt", "Flipper"],
  ["Tavolo da flipper con respingenti, corsie luminose e moltiplicatore", "Pinball table with bumpers, light lanes and a multiplier", "Mesa de pinball con rebotadores, carriles luminosos y multiplicador", "Flippertisch mit Bumpern, Leuchtbahnen und Multiplikator", "Table de flipper avec bumpers, couloirs lumineux et multiplicateur", "Stół do pinballa z odbijaczami, świecącymi torami i mnożnikiem", "Tamponlu, ışıklı şeritli ve çarpanlı langırt masası", "Mesa de flipper com para-choques, corredores luminosos e multiplicador"]),
 "parcheggio": (
  ["Parcheggio", "Parking", "Aparcamiento", "Einparken", "Créneau", "Parkowanie", "Park etme", "Estacionar"],
  ["Sei manovre a tempo vista dall'alto: a pettine, in parallelo e a spina di pesce", "Six timed manoeuvres seen from above: bay, parallel and angled parking", "Seis maniobras contrarreloj vistas desde arriba: en batería, en línea y en diagonal", "Sechs Manöver auf Zeit von oben: quer, längs und schräg einparken", "Six manœuvres chronométrées vues du dessus : en bataille, en créneau et en épi", "Sześć manewrów na czas z góry: prostopadle, równolegle i skośnie", "Yukarıdan görünen altı zamanlı manevra: dik, paralel ve açılı park", "Seis manobras cronometradas vistas de cima: em espinha, em paralelo e na diagonal"]),
 "difesa": (
  ["Difesa", "Defense", "Defensa", "Verteidigung", "Défense", "Obrona", "Savunma", "Defesa"],
  ["Tower defense: costruisci e migliora quattro tipi di torri e ferma le ondate", "Tower defense: build and upgrade four kinds of towers and stop the waves", "Tower defense: construye y mejora cuatro tipos de torres y detén las oleadas", "Tower Defense: baue und verbessere vier Turmarten und halte die Wellen auf", "Tower defense : construisez et améliorez quatre types de tours et arrêtez les vagues", "Tower defense: buduj i ulepszaj cztery rodzaje wież i zatrzymaj fale", "Kule savunması: dört çeşit kule kur, geliştir ve dalgaları durdur", "Tower defense: constrói e melhora quatro tipos de torres e trava as vagas"]),
 "guida-eco": (
  ["Guida a basso consumo", "Eco driving", "Conducción eficiente", "Sparsam fahren", "Éco-conduite", "Ekojazda", "Ekonomik sürüş", "Condução económica"],
  ["Arriva alla colonnina con la batteria quasi scarica: dosa l'acceleratore e recupera in frenata", "Reach the charger with an almost empty battery: go easy on the pedal and regenerate when braking", "Llega al cargador con la batería casi vacía: dosifica el acelerador y recupera al frenar", "Erreiche die Ladesäule mit fast leerem Akku: sanft Gas geben und beim Bremsen rekuperieren", "Atteignez la borne avec une batterie presque vide : dosez l'accélérateur et récupérez au freinage", "Dojedź do ładowarki z prawie pustą baterią: dawkuj gaz i odzyskuj energię przy hamowaniu", "Neredeyse boş bataryayla istasyona ulaş: gazı ayarla, frenle enerji kazan", "Chega ao carregador com a bateria quase vazia: doseia o acelerador e recupera a travar"]),
 "stazione": (
  ["Stazione di ricarica", "Charging station", "Estación de carga", "Ladestation", "Station de recharge", "Stacja ładowania", "Şarj istasyonu", "Posto de carregamento"],
  ["Gestionale: costruisci colonnine, scegli il prezzo e fai crescere la stazione in 7 giorni", "Tycoon: build chargers, set the price and grow your station over 7 days", "Gestión: construye cargadores, elige el precio y haz crecer la estación en 7 días", "Wirtschaftsspiel: Ladesäulen bauen, Preis wählen, Station in 7 Tagen ausbauen", "Gestion : construisez des bornes, fixez le prix et développez la station en 7 jours", "Strategia: buduj ładowarki, ustal cenę i rozwijaj stację przez 7 dni", "Yönetim: şarj üniteleri kur, fiyatı seç ve istasyonu 7 günde büyüt", "Gestão: constrói carregadores, escolhe o preço e faz crescer o posto em 7 dias"]),
 "minigolf": (
  ["Minigolf", "Mini golf", "Minigolf", "Minigolf", "Minigolf", "Minigolf", "Mini golf", "Minigolfe"],
  ["Nove buche in 3D con pendenze, acqua e respingenti, da 1 a 4 giocatori a turno. Serve una WebView aggiornata", "Nine 3D holes with slopes, water and bumpers, 1 to 4 players taking turns. Needs an updated WebView", "Nueve hoyos en 3D con cuestas, agua y rebotadores, de 1 a 4 jugadores por turnos. Necesita una WebView actualizada", "Neun 3D-Bahnen mit Hängen, Wasser und Bumpern, 1 bis 4 Spieler abwechselnd. Benötigt eine aktuelle WebView", "Neuf trous en 3D avec pentes, eau et bumpers, de 1 à 4 joueurs à tour de rôle. Nécessite une WebView à jour", "Dziewięć dołków 3D ze spadkami, wodą i odbijaczami, od 1 do 4 graczy. Wymaga aktualnego WebView", "Eğimli, sulu ve tamponlu dokuz 3B delik, sırayla 1-4 oyuncu. Güncel bir WebView gerekir", "Nove buracos em 3D com rampas, água e para-choques, de 1 a 4 jogadores. Precisa de uma WebView atualizada"]),
 "corsa-barche": (
  ["Barche elettriche", "Electric boats", "Lanchas eléctricas", "Elektro-Boote", "Bateaux électriques", "Łodzie elektryczne", "Elektrikli tekneler", "Barcos elétricos"],
  ["Gara di motoscafi in 3D su lago, laguna e porto, fino a 4 giocatori a schermo diviso. Serve una WebView aggiornata", "3D speedboat racing on a lake, a lagoon and a harbour, up to 4 players split screen. Needs an updated WebView", "Carreras de lanchas en 3D en lago, laguna y puerto, hasta 4 jugadores en pantalla dividida. Necesita una WebView actualizada", "3D-Motorbootrennen auf See, Lagune und Hafen, bis zu 4 Spieler im geteilten Bildschirm. Benötigt eine aktuelle WebView", "Course de bateaux en 3D sur lac, lagune et port, jusqu'à 4 joueurs en écran partagé. Nécessite une WebView à jour", "Wyścigi motorówek 3D po jeziorze, lagunie i porcie, do 4 graczy na podzielonym ekranie. Wymaga aktualnego WebView", "Göl, lagün ve limanda 3B sürat teknesi yarışı, bölünmüş ekranda 4 oyuncuya kadar. Güncel bir WebView gerekir", "Corridas de lanchas em 3D em lago, lagoa e porto, até 4 jogadores em ecrã dividido. Precisa de uma WebView atualizada"]),
 "stanza-segreta": (
  ["La stanza segreta", "The secret room", "La habitación secreta", "Der geheime Raum", "La pièce secrète", "Tajemny pokój", "Gizli oda", "O quarto secreto"],
  ["Piccola avventura a enigmi: osserva, combina gli indizi e apri la porta", "A small puzzle adventure: look around, combine the clues and open the door", "Pequeña aventura de enigmas: observa, combina las pistas y abre la puerta", "Kleines Rätselabenteuer: umsehen, Hinweise kombinieren, Tür öffnen", "Petite aventure à énigmes : observez, combinez les indices et ouvrez la porte", "Mała przygoda z zagadkami: rozejrzyj się, połącz wskazówki i otwórz drzwi", "Küçük bir bulmaca macerası: etrafa bak, ipuçlarını birleştir, kapıyı aç", "Pequena aventura de enigmas: observa, junta as pistas e abre a porta"]),
 "dama": (
  ["Dama", "Checkers", "Damas", "Dame", "Dames", "Warcaby", "Dama", "Damas"],
  ["Contro il computer o in due · col tocco", "Against the computer or two players · touch", "Contra el ordenador o para dos · táctil", "Gegen den Computer oder zu zweit · Touch",
   "Contre l'ordinateur ou à deux · tactile", "Przeciw komputerowi lub we dwoje · dotyk", "Bilgisayara karşı veya iki kişi · dokunmatik", "Contra o computador ou a dois · toque"]),
 "forza-quattro": (
  ["Forza quattro", "Four in a row", "Cuatro en raya", "Vier in einer Reihe", "Quatre en ligne", "Cztery w rzędzie", "Dörtlü sıra", "Quatro em linha"],
  ["Contro il computer o in due · col tocco", "Against the computer or two players · touch", "Contra el ordenador o para dos · táctil", "Gegen den Computer oder zu zweit · Touch",
   "Contre l'ordinateur ou à deux · tactile", "Przeciw komputerowi lub we dwoje · dotyk", "Bilgisayara karşı veya iki kişi · dokunmatik", "Contra o computador ou a dois · toque"]),
}

if __name__ == "__main__":
    qui = os.path.dirname(os.path.abspath(__file__))
    radice = os.path.join(qui, "..")
    cartelle = [os.path.join(radice, "catalogo", "giochi"), os.path.join(radice, "app", "src", "main", "assets", "games")]
    fatti = 0
    for base in cartelle:
        for gid in sorted(os.listdir(base)):
            p = os.path.join(base, gid, "game.json")
            if not os.path.isfile(p):
                continue
            assert gid in G, "mancano i testi per " + gid
            nomi, descr = G[gid]
            assert len(nomi) == len(L) and len(descr) == len(L), gid
            j = json.load(open(p, encoding="utf-8"))
            j["nome"], j["descrizione"] = nomi[0], descr[0]
            j["nomi"] = dict(zip(L, nomi))
            j["descrizioni"] = dict(zip(L, descr))
            open(p, "w", encoding="utf-8").write(json.dumps(j, ensure_ascii=False, indent=2) + "\n")
            fatti += 1
    print(f"{fatti} game.json aggiornati in {len(L)} lingue")
