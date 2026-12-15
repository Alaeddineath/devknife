/*
 * DevKnife translations: English, French and Arabic.
 * t(key, params) fills {placeholders}; a missing key falls back to English, then to the key itself.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.DK = root.DK || {}).i18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LANGS = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'ar', name: 'العربية' }
  ];

  const en = {
    // shell
    copied: 'Copied', copy: 'Copy', copy_all: 'Copy all', copy_patch: 'Copy patch',
    home: 'Home', search_tools: 'Search tools…', language: 'Language',
    light_mode: 'Switch to light mode', dark_mode: 'Switch to dark mode',
    privacy_short: 'Everything runs in your browser. Nothing is uploaded.',
    privacy_long: 'DevKnife runs entirely in your browser and works offline. Your inputs never leave this device; they are only kept in local storage so each tool remembers where you were.',
    forget_inputs: 'Forget my inputs', forgotten: 'Saved inputs cleared',
    hero_title: 'Every small dev tool, one fast tab.',
    hero_sub: 'Format JSON, compare text, decode JWTs, test regexes, convert timestamps, read cron and more. Private, offline and instant.',
    smart_placeholder: 'Paste anything: a JWT, JSON, a timestamp, a cron line, a UUID, a colour…',
    smart_hint: 'DevKnife will guess what it is and open the right tool.',
    looks_like: 'Looks like', enter_to_open: 'Enter opens the first one', nothing_found: 'No tool matches that',
    group_data: 'Data', group_web: 'Web & tokens', group_time: 'Time', group_gen: 'Generate & hash', group_text: 'Text', group_design: 'Design',

    tool_json: 'JSON', tool_json_desc: 'Format, validate, explore and convert JSON with exact error positions.', tool_json_keys: 'json format validate prettify minify tree yaml typescript query',
    tool_diff: 'Text diff', tool_diff_desc: 'Compare two texts line by line, with word-level changes and a patch.', tool_diff_keys: 'diff compare patch changes merge',
    tool_jwt: 'JWT', tool_jwt_desc: 'Decode, verify and sign JSON Web Tokens without sending them anywhere.', tool_jwt_keys: 'jwt token bearer decode verify sign hmac claims',
    tool_encode: 'Encoders', tool_encode_desc: 'Base64, URL, HTML entities and hex, both ways, plus a URL inspector.', tool_encode_keys: 'base64 url encode decode html entities hex percent inspector',
    tool_time: 'Timestamps', tool_time_desc: 'Convert Unix time and dates, across time zones, with relative time.', tool_time_keys: 'unix epoch timestamp date time zone iso utc',
    tool_cron: 'Cron', tool_cron_desc: 'Read a cron expression in plain words and see its next runs.', tool_cron_keys: 'cron crontab schedule next runs',
    tool_hash: 'Hashes', tool_hash_desc: 'MD5, SHA-1, SHA-2 and CRC-32 of any text, plus HMAC and hash compare.', tool_hash_keys: 'hash md5 sha1 sha256 sha512 crc32 hmac checksum',
    tool_generate: 'Generators', tool_generate_desc: 'UUID v4 and v7, strong passwords, random tokens and a UUID inspector.', tool_generate_keys: 'uuid guid password random token generate',
    tool_regex: 'Regex', tool_regex_desc: 'Test regular expressions live, see groups, replace, and learn from a cheat sheet.', tool_regex_keys: 'regex regexp regular expression match replace test',
    tool_numbase: 'Number bases', tool_numbase_desc: 'Binary, octal, decimal and hex, with any size and two’s complement.', tool_numbase_keys: 'binary hex octal decimal base convert bits twos complement',
    tool_case: 'Text case', tool_case_desc: 'camelCase, snake_case, kebab-case and more, plus line tools and counts.', tool_case_keys: 'case camel snake kebab pascal slug title sort lines count',
    tool_color: 'Colours', tool_color_desc: 'Convert colours, check contrast against WCAG and build a shade scale.', tool_color_keys: 'color colour hex rgb hsl oklch contrast wcag palette',

    detect_jwt: 'JWT', detect_json: 'JSON', detect_uuid: 'UUID', detect_time: 'Timestamp', detect_cron: 'Cron', detect_color: 'Colour',
    detect_numbase: 'Number', detect_regex: 'Regex', detect_url: 'URL', detect_html: 'HTML entities', detect_base64: 'Base64',
    detect_hex: 'Hex', detect_diff: 'Two versions', detect_case: 'Text',

    // common
    sample: 'Sample', clear: 'Clear', input: 'Input', swap: 'Swap', remove: 'Remove', replace: 'Replace', generate: 'Generate',
    parts: 'Parts', large: 'large', auto: 'Auto', length: 'Length',

    // JSON
    indent_2: '2 spaces', indent_4: '4 spaces', indent_tab: 'Tab', minify: 'Minify', sort_keys: 'Sort keys', relaxed: 'Fix common mistakes',
    json_placeholder: 'Paste JSON here', formatted: 'Formatted', tree: 'Tree', query: 'Query',
    n_items: 'items: {n}', tree_truncated: 'Tree cut short: too many nodes to show.', query_invalid: 'This path is not valid. Try $.owner.login or $.tags[0].',
    line_col: 'Line {line}, column {col}', show_me: 'Show me', json_valid: 'Valid JSON', json_repaired: 'Valid once repaired',
    json_stats: '{keys} keys, {values} values, depth {depth}', dup_key: 'Duplicate key "{key}" on line {line}',
    json_err_comment: 'Comments are not allowed in JSON', json_err_unexpected_end: 'The text ends too early',
    json_err_unexpected_char: 'Unexpected {ch}', json_err_expected: 'Expected {what} but found {ch}',
    json_err_trailing_comma: 'Trailing comma before the closing bracket', json_err_unclosed: 'This {what} is never closed',
    json_err_bad_escape: 'Invalid escape \\{esc}', json_err_control_char: 'Raw control character inside a string; escape it',
    json_err_bad_number: 'This number is not written the JSON way', json_err_empty: 'Nothing to read yet', json_err_trailing: 'Extra text after the JSON: {ch}',

    // diff
    side_by_side: 'Side by side', patch: 'Patch', ignore_ws: 'Ignore whitespace', ignore_case: 'Ignore case', as_json: 'Compare as JSON',
    original: 'Original', changed: 'Changed', diff_empty: 'Paste two texts to compare them.', identical: 'The two texts are identical.',
    lines_changed: 'lines',

    // JWT
    decode: 'Decode', create: 'Create', token: 'Token', header: 'Header', payload: 'Payload', claims: 'Claims',
    verify_sig: 'Verify signature', secret: 'Secret', secret_b64: 'Secret is Base64', jwt_secret_note: 'The secret stays on this device and is never saved.',
    add_exp: 'Expire in one hour', signed_token: 'Signed token', sig_valid: 'Signature verified', sig_invalid: 'Signature does not match',
    sig_unsupported: '{alg} needs a public key; only HMAC (HS256, HS384, HS512) can be checked here', sig_error: 'Could not check the signature',
    need_secret: 'Enter a secret to sign the token.',
    jwt_err_empty: 'Paste a token to decode it', jwt_err_segments: 'A JWT has 3 parts separated by dots; this one has {n}',
    jwt_err_jwe: 'This is an encrypted token (JWE); its content cannot be read without the key',
    jwt_err_header_b64: 'The header is not valid Base64URL', jwt_err_header_json: 'The header is not valid JSON',
    jwt_err_payload_b64: 'The payload is not valid Base64URL', jwt_err_payload_json: 'The payload is not valid JSON',
    jwt_expired: 'Expired {when}', jwt_valid_until: 'Valid, expires {when}', jwt_not_yet: 'Not valid yet, starts {when}', jwt_no_exp: 'No expiry',
    claim_iss: 'Issuer', claim_sub: 'Subject', claim_aud: 'Audience', claim_exp: 'Expires', claim_nbf: 'Not before', claim_iat: 'Issued at',
    claim_jti: 'Token ID', claim_scope: 'Scopes', claim_azp: 'Authorised party', claim_name: 'Name', claim_email: 'Email',
    claim_auth_time: 'Signed in at', claim_nonce: 'Nonce', claim_roles: 'Roles', no_claims: 'No claims',

    // regex
    flag_g: 'Global: find every match', flag_i: 'Ignore case', flag_m: 'Multiline: ^ and $ match at each line',
    flag_s: 'Dot matches new lines', flag_u: 'Unicode', flag_y: 'Sticky', flag_d: 'Indices for groups',
    pattern_library: 'Common patterns', lib_email: 'Email', lib_url: 'URL', lib_ipv4: 'IPv4', lib_uuid: 'UUID', lib_date: 'ISO date',
    lib_hex: 'Hex colour', lib_semver: 'Version (semver)', lib_phone: 'Phone number',
    test_text: 'Test text', matches: 'Matches', match_list: 'Match list', cheatsheet: 'Cheat sheet',
    cs_any: 'Any character except a new line', cs_classes: 'Digit, word character, whitespace', cs_negated: 'Not a digit, word character, whitespace',
    cs_set: 'One of the characters in a set', cs_anchors: 'Start, end, word boundary', cs_quant: 'Zero or more, one or more, optional, between 2 and 5',
    cs_lazy: 'As few as possible', cs_groups: 'Capturing and non-capturing groups', cs_named: 'Named group', cs_backref: 'Same text as a group again',
    cs_look: 'Followed by, not followed by', cs_lookbehind: 'Preceded by, not preceded by', cs_alt: 'Either one or the other', cs_replace: 'In the replacement: group 1, named group, whole match',
    regex_sample: 'Write to ada@example.com or grace.hopper@navy.mil before 2026-12-31.\nRelease v2.4.1 ships on 2027-01-15, colour #7c5cff.\nServer 192.168.1.20 answers on https://devknife.dev/api.',
    regex_empty: 'Type a pattern to start.', regex_timeout: 'The pattern took too long and was stopped. It may backtrack catastrophically.',
    no_text: 'Add some test text.', n_matches: 'Matches: {n}', no_matches: 'No matches', empty_match: 'empty match',

    // encoders
    url_encoding: 'URL', html_entities: 'HTML entities', url_inspector: 'URL inspector', plain_text: 'Plain text', type_or_paste: 'Type or paste here',
    encoded: 'Encoded', url_encoded: 'URL-encoded', urlsafe: 'URL-safe', full_url: 'Encode a whole URL', plus_spaces: 'Spaces as +',
    non_ascii: 'Encode non-ASCII too', spaced: 'Spaces between bytes', binary_note: 'Binary data, {n} bytes: {hex}',
    url_partial: 'Some sequences are malformed; they were left as they are.',
    enc_err_b64_chars: 'This is not Base64: it has characters outside the alphabet', enc_err_b64_length: 'The Base64 length is wrong; some characters are missing',
    enc_err_hex_chars: 'Hex can only contain 0-9 and a-f', enc_err_hex_length: 'Hex needs an even number of digits', enc_err_url_invalid: 'This is not a full URL',
    query_params: 'Query parameters ({n})', no_params: 'No query parameters',
    u_protocol: 'Protocol', u_user: 'User', u_password: 'Password', u_host: 'Host', u_port: 'Port', u_path: 'Path', u_hash: 'Fragment', u_origin: 'Origin',

    // time
    now_unix: 'Unix seconds', now_ms: 'Unix milliseconds', local_zone: 'Your time zone', now: 'Now', time_zones: 'Time zones',
    add_zone: 'Add a zone, e.g. Asia/Tokyo', bad_zone: 'Unknown time zone',
    time_err_empty: 'Type a timestamp or a date', time_err_range: 'This date is out of range', time_err_unknown: 'Could not read this as a date or a timestamp',
    read_as_s: 'Read as seconds', read_as_ms: 'Read as milliseconds', read_as_us: 'Read as microseconds', read_as_ns: 'Read as nanoseconds',
    read_as_date: 'Read as a date', read_as_now: 'The current time',
    unix_s: 'Unix (s)', unix_ms: 'Unix (ms)', iso_local: 'ISO with offset', local_time: 'Local time', relative: 'Relative', day_week: 'Day and week', day_n: 'Day {n}',

    // cron
    f_minute: 'Minute', f_hour: 'Hour', f_dom: 'Day of month', f_month: 'Month', f_dow: 'Day of week',
    next_runs: 'Next runs', fields: 'Fields', never_runs: 'This schedule never runs.',
    cron_err_empty: 'Type a cron expression', cron_err_reboot: '@reboot runs at start-up, not on a schedule',
    cron_err_macro: 'Unknown shortcut {token}', cron_err_fields: 'Cron needs 5 fields; this has {n}',
    cron_err_bad_value: '{field}: "{token}" is not valid', cron_err_range: '{field}: {value} is outside {min}–{max}',
    cron_err_bad_step: 'A step must be a whole number above 0', cron_err_reversed: 'A range must go from low to high',
    cron_err_unsupported: '{token} is not supported by standard cron',

    // hashes
    hmac_key: 'HMAC key (optional)', uppercase: 'Uppercase', digests: 'Digests', compare_hash: 'Paste a hash to compare',
    hash_match: 'Matches {algo}', hash_nomatch: 'No digest matches',

    // generators
    how_many: 'How many', no_hyphens: 'No hyphens', uuid_versions: 'v4 is random; v7 starts with the time, so it sorts.',
    password: 'Password', no_ambiguous: 'Avoid look-alikes (0 O l 1)', hex_token: 'Hex token', uuid_inspector: 'UUID inspector',
    strength_weak: 'Weak', strength_fair: 'Fair', strength_strong: 'Strong', strength_very_strong: 'Very strong',
    uuid_invalid: 'This is not a UUID', canonical: 'Canonical', version: 'Version', uuid_nil: 'Nil UUID (all zeros)', uuid_max: 'Max UUID (all ones)',
    variant: 'Variant', variant_ncs: 'NCS (old)', variant_rfc: 'RFC 9562', variant_microsoft: 'Microsoft', variant_future: 'Reserved',
    created: 'Created', node: 'Node',

    // colours
    pick_color: 'Colour', contrast: 'Contrast', text_color: 'Text', background: 'Background',
    contrast_big: 'Big heading', contrast_small: 'Body text should be easy to read on this background.',
    scale: 'Shade scale', click_copy: 'Click a shade to copy it', bad_color: 'Not a colour I can read',

    // numbers
    twos: 'Two’s complement', num_err_empty: 'Type a number', num_err_digits: 'Only digits valid in base {base}',
    decimal: 'Decimal', hexadecimal: 'Hexadecimal', octal: 'Octal', binary: 'Binary', bit_length: 'Bits', character: 'Character', does_not_fit: 'does not fit',

    // text
    op_sort: 'Sort lines', op_unique: 'Remove duplicates', op_reverse: 'Reverse lines', op_trim: 'Trim spaces', op_noblank: 'Remove blank lines',
    text_counts: 'Characters {chars} · Words {words} · Lines {lines} · Bytes {bytes}'
  };

  const fr = {
    copied: 'Copié', copy: 'Copier', copy_all: 'Tout copier', copy_patch: 'Copier le patch',
    home: 'Accueil', search_tools: 'Chercher un outil…', language: 'Langue',
    light_mode: 'Passer en mode clair', dark_mode: 'Passer en mode sombre',
    privacy_short: 'Tout se passe dans votre navigateur. Rien n’est envoyé.',
    privacy_long: 'DevKnife fonctionne entièrement dans votre navigateur, même hors ligne. Vos saisies ne quittent jamais cet appareil ; elles restent seulement en stockage local pour que chaque outil retrouve votre travail.',
    forget_inputs: 'Oublier mes saisies', forgotten: 'Saisies effacées',
    hero_title: 'Tous les petits outils de dev, dans un seul onglet.',
    hero_sub: 'Formatez du JSON, comparez des textes, décodez des JWT, testez des regex, convertissez des timestamps, lisez du cron et plus encore. Privé, hors ligne et instantané.',
    smart_placeholder: 'Collez n’importe quoi : un JWT, du JSON, un timestamp, une ligne cron, un UUID, une couleur…',
    smart_hint: 'DevKnife devine ce que c’est et ouvre le bon outil.',
    looks_like: 'Ressemble à', enter_to_open: 'Entrée ouvre le premier', nothing_found: 'Aucun outil ne correspond',
    group_data: 'Données', group_web: 'Web et jetons', group_time: 'Temps', group_gen: 'Générer et hacher', group_text: 'Texte', group_design: 'Design',

    tool_json: 'JSON', tool_json_desc: 'Formatez, validez, explorez et convertissez du JSON, avec la position exacte des erreurs.', tool_json_keys: 'json formater valider indenter minifier arbre yaml typescript requête',
    tool_diff: 'Diff de texte', tool_diff_desc: 'Comparez deux textes ligne par ligne, avec les mots changés et un patch.', tool_diff_keys: 'diff comparer patch différences',
    tool_jwt: 'JWT', tool_jwt_desc: 'Décodez, vérifiez et signez des JSON Web Tokens sans les envoyer nulle part.', tool_jwt_keys: 'jwt jeton bearer décoder vérifier signer hmac claims',
    tool_encode: 'Encodeurs', tool_encode_desc: 'Base64, URL, entités HTML et hexa dans les deux sens, plus un inspecteur d’URL.', tool_encode_keys: 'base64 url encoder décoder html entités hexa inspecteur',
    tool_time: 'Timestamps', tool_time_desc: 'Convertissez temps Unix et dates, dans plusieurs fuseaux, avec le temps relatif.', tool_time_keys: 'unix epoch timestamp date heure fuseau iso utc',
    tool_cron: 'Cron', tool_cron_desc: 'Lisez une expression cron en mots simples et voyez ses prochaines exécutions.', tool_cron_keys: 'cron crontab planification prochaines',
    tool_hash: 'Empreintes', tool_hash_desc: 'MD5, SHA-1, SHA-2 et CRC-32 de n’importe quel texte, plus HMAC et comparaison.', tool_hash_keys: 'hash empreinte md5 sha1 sha256 sha512 crc32 hmac somme',
    tool_generate: 'Générateurs', tool_generate_desc: 'UUID v4 et v7, mots de passe solides, jetons aléatoires et inspecteur d’UUID.', tool_generate_keys: 'uuid guid mot de passe aléatoire jeton générer',
    tool_regex: 'Regex', tool_regex_desc: 'Testez des expressions régulières en direct, voyez les groupes, remplacez, avec un aide-mémoire.', tool_regex_keys: 'regex expression régulière correspondance remplacer tester',
    tool_numbase: 'Bases numériques', tool_numbase_desc: 'Binaire, octal, décimal et hexa, sans limite de taille, avec le complément à deux.', tool_numbase_keys: 'binaire hexa octal décimal base convertir bits complément',
    tool_case: 'Casse du texte', tool_case_desc: 'camelCase, snake_case, kebab-case et plus, avec outils de lignes et compteurs.', tool_case_keys: 'casse camel snake kebab pascal slug titre trier lignes compter',
    tool_color: 'Couleurs', tool_color_desc: 'Convertissez des couleurs, vérifiez le contraste WCAG et créez une gamme de teintes.', tool_color_keys: 'couleur hex rgb hsl oklch contraste wcag palette',

    detect_jwt: 'JWT', detect_json: 'JSON', detect_uuid: 'UUID', detect_time: 'Timestamp', detect_cron: 'Cron', detect_color: 'Couleur',
    detect_numbase: 'Nombre', detect_regex: 'Regex', detect_url: 'URL', detect_html: 'Entités HTML', detect_base64: 'Base64',
    detect_hex: 'Hexa', detect_diff: 'Deux versions', detect_case: 'Texte',

    sample: 'Exemple', clear: 'Effacer', input: 'Entrée', swap: 'Inverser', remove: 'Retirer', replace: 'Remplacer', generate: 'Générer',
    parts: 'Parties', large: 'grand', auto: 'Auto', length: 'Longueur',

    indent_2: '2 espaces', indent_4: '4 espaces', indent_tab: 'Tabulation', minify: 'Minifier', sort_keys: 'Trier les clés', relaxed: 'Corriger les erreurs courantes',
    json_placeholder: 'Collez du JSON ici', formatted: 'Formaté', tree: 'Arbre', query: 'Requête',
    n_items: '{n} éléments', tree_truncated: 'Arbre tronqué : trop de nœuds à afficher.', query_invalid: 'Ce chemin n’est pas valide. Essayez $.owner.login ou $.tags[0].',
    line_col: 'Ligne {line}, colonne {col}', show_me: 'Montrer', json_valid: 'JSON valide', json_repaired: 'Valide une fois corrigé',
    json_stats: '{keys} clés, {values} valeurs, profondeur {depth}', dup_key: 'Clé « {key} » en double à la ligne {line}',
    json_err_comment: 'Les commentaires ne sont pas autorisés en JSON', json_err_unexpected_end: 'Le texte s’arrête trop tôt',
    json_err_unexpected_char: '{ch} inattendu', json_err_expected: '{what} attendu, mais {ch} trouvé',
    json_err_trailing_comma: 'Virgule en trop avant la fermeture', json_err_unclosed: 'Ce {what} n’est jamais fermé',
    json_err_bad_escape: 'Échappement invalide \\{esc}', json_err_control_char: 'Caractère de contrôle brut dans une chaîne ; échappez-le',
    json_err_bad_number: 'Ce nombre n’est pas écrit à la manière JSON', json_err_empty: 'Rien à lire pour l’instant', json_err_trailing: 'Texte en trop après le JSON : {ch}',

    side_by_side: 'Côte à côte', patch: 'Patch', ignore_ws: 'Ignorer les espaces', ignore_case: 'Ignorer la casse', as_json: 'Comparer en JSON',
    original: 'Original', changed: 'Modifié', diff_empty: 'Collez deux textes pour les comparer.', identical: 'Les deux textes sont identiques.',
    lines_changed: 'lignes',

    decode: 'Décoder', create: 'Créer', token: 'Jeton', header: 'En-tête', payload: 'Contenu', claims: 'Claims',
    verify_sig: 'Vérifier la signature', secret: 'Secret', secret_b64: 'Secret en Base64', jwt_secret_note: 'Le secret reste sur cet appareil et n’est jamais enregistré.',
    add_exp: 'Expire dans une heure', signed_token: 'Jeton signé', sig_valid: 'Signature vérifiée', sig_invalid: 'La signature ne correspond pas',
    sig_unsupported: '{alg} demande une clé publique ; seul HMAC (HS256, HS384, HS512) peut être vérifié ici', sig_error: 'Impossible de vérifier la signature',
    need_secret: 'Saisissez un secret pour signer le jeton.',
    jwt_err_empty: 'Collez un jeton pour le décoder', jwt_err_segments: 'Un JWT a 3 parties séparées par des points ; celui-ci en a {n}',
    jwt_err_jwe: 'C’est un jeton chiffré (JWE) ; son contenu est illisible sans la clé',
    jwt_err_header_b64: 'L’en-tête n’est pas du Base64URL valide', jwt_err_header_json: 'L’en-tête n’est pas du JSON valide',
    jwt_err_payload_b64: 'Le contenu n’est pas du Base64URL valide', jwt_err_payload_json: 'Le contenu n’est pas du JSON valide',
    jwt_expired: 'Expiré {when}', jwt_valid_until: 'Valide, expire {when}', jwt_not_yet: 'Pas encore valide, commence {when}', jwt_no_exp: 'Sans expiration',
    claim_iss: 'Émetteur', claim_sub: 'Sujet', claim_aud: 'Audience', claim_exp: 'Expiration', claim_nbf: 'Pas avant', claim_iat: 'Émis le',
    claim_jti: 'ID du jeton', claim_scope: 'Portées', claim_azp: 'Partie autorisée', claim_name: 'Nom', claim_email: 'E-mail',
    claim_auth_time: 'Connecté le', claim_nonce: 'Nonce', claim_roles: 'Rôles', no_claims: 'Aucun claim',

    flag_g: 'Global : trouver toutes les correspondances', flag_i: 'Ignorer la casse', flag_m: 'Multiligne : ^ et $ à chaque ligne',
    flag_s: 'Le point inclut les retours à la ligne', flag_u: 'Unicode', flag_y: 'Collant', flag_d: 'Indices des groupes',
    pattern_library: 'Motifs courants', lib_email: 'E-mail', lib_url: 'URL', lib_ipv4: 'IPv4', lib_uuid: 'UUID', lib_date: 'Date ISO',
    lib_hex: 'Couleur hexa', lib_semver: 'Version (semver)', lib_phone: 'Numéro de téléphone',
    test_text: 'Texte de test', matches: 'Correspondances', match_list: 'Liste des correspondances', cheatsheet: 'Aide-mémoire',
    cs_any: 'N’importe quel caractère sauf un retour à la ligne', cs_classes: 'Chiffre, caractère de mot, espace', cs_negated: 'Pas un chiffre, caractère de mot, espace',
    cs_set: 'Un des caractères d’un ensemble', cs_anchors: 'Début, fin, limite de mot', cs_quant: 'Zéro ou plus, un ou plus, facultatif, entre 2 et 5',
    cs_lazy: 'Le moins possible', cs_groups: 'Groupes capturants et non capturants', cs_named: 'Groupe nommé', cs_backref: 'Le même texte qu’un groupe',
    cs_look: 'Suivi de, non suivi de', cs_lookbehind: 'Précédé de, non précédé de', cs_alt: 'L’un ou l’autre', cs_replace: 'Dans le remplacement : groupe 1, groupe nommé, tout',
    regex_sample: 'Écrivez à ada@example.com ou grace.hopper@navy.mil avant le 2026-12-31.\nLa version v2.4.1 sort le 2027-01-15, couleur #7c5cff.\nLe serveur 192.168.1.20 répond sur https://devknife.dev/api.',
    regex_empty: 'Tapez un motif pour commencer.', regex_timeout: 'Le motif a pris trop de temps et a été arrêté. Il fait peut-être un retour arrière catastrophique.',
    no_text: 'Ajoutez un texte de test.', n_matches: 'Correspondances : {n}', no_matches: 'Aucune correspondance', empty_match: 'correspondance vide',

    url_encoding: 'URL', html_entities: 'Entités HTML', url_inspector: 'Inspecteur d’URL', plain_text: 'Texte brut', type_or_paste: 'Tapez ou collez ici',
    encoded: 'Encodé', url_encoded: 'Encodé URL', urlsafe: 'Compatible URL', full_url: 'Encoder une URL entière', plus_spaces: 'Espaces en +',
    non_ascii: 'Encoder aussi le non-ASCII', spaced: 'Espaces entre les octets', binary_note: 'Données binaires, {n} octets : {hex}',
    url_partial: 'Certaines séquences sont mal formées ; elles ont été laissées telles quelles.',
    enc_err_b64_chars: 'Ce n’est pas du Base64 : des caractères sont hors de l’alphabet', enc_err_b64_length: 'La longueur Base64 est fausse ; il manque des caractères',
    enc_err_hex_chars: 'L’hexa ne contient que 0-9 et a-f', enc_err_hex_length: 'L’hexa demande un nombre pair de chiffres', enc_err_url_invalid: 'Ce n’est pas une URL complète',
    query_params: 'Paramètres de requête ({n})', no_params: 'Aucun paramètre de requête',
    u_protocol: 'Protocole', u_user: 'Utilisateur', u_password: 'Mot de passe', u_host: 'Hôte', u_port: 'Port', u_path: 'Chemin', u_hash: 'Fragment', u_origin: 'Origine',

    now_unix: 'Secondes Unix', now_ms: 'Millisecondes Unix', local_zone: 'Votre fuseau', now: 'Maintenant', time_zones: 'Fuseaux horaires',
    add_zone: 'Ajouter un fuseau, ex. Asia/Tokyo', bad_zone: 'Fuseau horaire inconnu',
    time_err_empty: 'Tapez un timestamp ou une date', time_err_range: 'Cette date est hors limites', time_err_unknown: 'Impossible de lire ceci comme une date ou un timestamp',
    read_as_s: 'Lu en secondes', read_as_ms: 'Lu en millisecondes', read_as_us: 'Lu en microsecondes', read_as_ns: 'Lu en nanosecondes',
    read_as_date: 'Lu comme une date', read_as_now: 'L’heure actuelle',
    unix_s: 'Unix (s)', unix_ms: 'Unix (ms)', iso_local: 'ISO avec décalage', local_time: 'Heure locale', relative: 'Relatif', day_week: 'Jour et semaine', day_n: 'Jour {n}',

    f_minute: 'Minute', f_hour: 'Heure', f_dom: 'Jour du mois', f_month: 'Mois', f_dow: 'Jour de la semaine',
    next_runs: 'Prochaines exécutions', fields: 'Champs', never_runs: 'Cette planification ne s’exécute jamais.',
    cron_err_empty: 'Tapez une expression cron', cron_err_reboot: '@reboot s’exécute au démarrage, pas selon un horaire',
    cron_err_macro: 'Raccourci inconnu {token}', cron_err_fields: 'Cron demande 5 champs ; il y en a {n}',
    cron_err_bad_value: '{field} : « {token} » n’est pas valide', cron_err_range: '{field} : {value} est hors de {min}–{max}',
    cron_err_bad_step: 'Un pas doit être un entier supérieur à 0', cron_err_reversed: 'Une plage doit aller du plus petit au plus grand',
    cron_err_unsupported: '{token} n’est pas pris en charge par le cron standard',

    hmac_key: 'Clé HMAC (facultatif)', uppercase: 'Majuscules', digests: 'Empreintes', compare_hash: 'Collez une empreinte à comparer',
    hash_match: 'Correspond à {algo}', hash_nomatch: 'Aucune empreinte ne correspond',

    how_many: 'Combien', no_hyphens: 'Sans tirets', uuid_versions: 'La v4 est aléatoire ; la v7 commence par l’heure, donc elle se trie.',
    password: 'Mot de passe', no_ambiguous: 'Éviter les sosies (0 O l 1)', hex_token: 'Jeton hexa', uuid_inspector: 'Inspecteur d’UUID',
    strength_weak: 'Faible', strength_fair: 'Moyen', strength_strong: 'Solide', strength_very_strong: 'Très solide',
    uuid_invalid: 'Ce n’est pas un UUID', canonical: 'Forme canonique', version: 'Version', uuid_nil: 'UUID nul (que des zéros)', uuid_max: 'UUID max (que des uns)',
    variant: 'Variante', variant_ncs: 'NCS (ancien)', variant_rfc: 'RFC 9562', variant_microsoft: 'Microsoft', variant_future: 'Réservé',
    created: 'Créé', node: 'Nœud',

    pick_color: 'Couleur', contrast: 'Contraste', text_color: 'Texte', background: 'Fond',
    contrast_big: 'Grand titre', contrast_small: 'Le texte courant doit rester facile à lire sur ce fond.',
    scale: 'Gamme de teintes', click_copy: 'Cliquez sur une teinte pour la copier', bad_color: 'Couleur illisible',

    twos: 'Complément à deux', num_err_empty: 'Tapez un nombre', num_err_digits: 'Seulement des chiffres valides en base {base}',
    decimal: 'Décimal', hexadecimal: 'Hexadécimal', octal: 'Octal', binary: 'Binaire', bit_length: 'Bits', character: 'Caractère', does_not_fit: 'ne tient pas',

    op_sort: 'Trier les lignes', op_unique: 'Retirer les doublons', op_reverse: 'Inverser les lignes', op_trim: 'Enlever les espaces', op_noblank: 'Retirer les lignes vides',
    text_counts: 'Caractères {chars} · Mots {words} · Lignes {lines} · Octets {bytes}'
  };

  const ar = {
    copied: 'تم النسخ', copy: 'نسخ', copy_all: 'نسخ الكل', copy_patch: 'نسخ الرقعة',
    home: 'الرئيسية', search_tools: 'ابحث عن أداة…', language: 'اللغة',
    light_mode: 'الوضع الفاتح', dark_mode: 'الوضع الداكن',
    privacy_short: 'كل شيء يعمل في متصفحك. لا يُرفع أي شيء.',
    privacy_long: 'يعمل DevKnife بالكامل في متصفحك ودون اتصال. مدخلاتك لا تغادر هذا الجهاز أبدًا، وتُحفظ فقط في التخزين المحلي ليتذكر كل أداة أين توقفت.',
    forget_inputs: 'امسح مدخلاتي', forgotten: 'تم مسح المدخلات المحفوظة',
    hero_title: 'كل أدوات المطوّر الصغيرة في تبويب واحد سريع.',
    hero_sub: 'نسّق JSON، قارن النصوص، افكّ رموز JWT، جرّب التعابير النمطية، حوّل الطوابع الزمنية، اقرأ cron والمزيد. خاص، دون اتصال، وفوري.',
    smart_placeholder: 'الصق أي شيء: JWT أو JSON أو طابع زمني أو سطر cron أو UUID أو لون…',
    smart_hint: 'سيخمّن DevKnife نوعه ويفتح الأداة المناسبة.',
    looks_like: 'يبدو أنه', enter_to_open: 'Enter يفتح الأول', nothing_found: 'لا توجد أداة مطابقة',
    group_data: 'البيانات', group_web: 'الويب والرموز', group_time: 'الوقت', group_gen: 'التوليد والتجزئة', group_text: 'النص', group_design: 'التصميم',

    tool_json: 'JSON', tool_json_desc: 'نسّق JSON وتحقق منه واستكشفه وحوّله، مع موضع الخطأ بدقة.', tool_json_keys: 'json تنسيق تحقق شجرة yaml typescript استعلام',
    tool_diff: 'مقارنة النصوص', tool_diff_desc: 'قارن نصين سطرًا بسطر، مع الكلمات المتغيرة ورقعة patch.', tool_diff_keys: 'diff مقارنة فروق patch',
    tool_jwt: 'JWT', tool_jwt_desc: 'افكّ رموز JSON Web Token وتحقق منها ووقّعها دون إرسالها لأي مكان.', tool_jwt_keys: 'jwt رمز bearer فك تحقق توقيع hmac',
    tool_encode: 'الترميز', tool_encode_desc: 'Base64 وURL وكيانات HTML والست عشري في الاتجاهين، مع فاحص روابط.', tool_encode_keys: 'base64 url ترميز فك html hex رابط',
    tool_time: 'الطوابع الزمنية', tool_time_desc: 'حوّل وقت Unix والتواريخ عبر المناطق الزمنية، مع الوقت النسبي.', tool_time_keys: 'unix epoch طابع زمني تاريخ وقت منطقة iso utc',
    tool_cron: 'Cron', tool_cron_desc: 'اقرأ تعبير cron بكلمات بسيطة واعرف مواعيد تشغيله القادمة.', tool_cron_keys: 'cron crontab جدولة مواعيد',
    tool_hash: 'التجزئة', tool_hash_desc: 'MD5 وSHA-1 وSHA-2 وCRC-32 لأي نص، مع HMAC ومقارنة البصمات.', tool_hash_keys: 'hash تجزئة بصمة md5 sha1 sha256 sha512 crc32 hmac',
    tool_generate: 'المولّدات', tool_generate_desc: 'UUID بالإصدارين 4 و7، كلمات مرور قوية، رموز عشوائية وفاحص UUID.', tool_generate_keys: 'uuid guid كلمة مرور عشوائي رمز توليد',
    tool_regex: 'التعابير النمطية', tool_regex_desc: 'جرّب التعابير النمطية مباشرة، شاهد المجموعات، استبدل، وتعلّم من ورقة مرجعية.', tool_regex_keys: 'regex تعبير نمطي مطابقة استبدال',
    tool_numbase: 'أنظمة العد', tool_numbase_desc: 'ثنائي وثماني وعشري وست عشري، بأي حجم، مع المتمم الثنائي.', tool_numbase_keys: 'ثنائي hex ثماني عشري أساس تحويل بت',
    tool_case: 'حالة النص', tool_case_desc: 'camelCase وsnake_case وkebab-case وغيرها، مع أدوات الأسطر والعدّ.', tool_case_keys: 'حالة camel snake kebab pascal slug ترتيب أسطر عد',
    tool_color: 'الألوان', tool_color_desc: 'حوّل الألوان، افحص التباين وفق WCAG، وأنشئ تدرجًا من الدرجات.', tool_color_keys: 'لون hex rgb hsl oklch تباين wcag لوحة',

    detect_jwt: 'JWT', detect_json: 'JSON', detect_uuid: 'UUID', detect_time: 'طابع زمني', detect_cron: 'Cron', detect_color: 'لون',
    detect_numbase: 'رقم', detect_regex: 'تعبير نمطي', detect_url: 'رابط', detect_html: 'كيانات HTML', detect_base64: 'Base64',
    detect_hex: 'ست عشري', detect_diff: 'نسختان', detect_case: 'نص',

    sample: 'مثال', clear: 'مسح', input: 'المدخل', swap: 'تبديل', remove: 'إزالة', replace: 'استبدال', generate: 'توليد',
    parts: 'الأجزاء', large: 'كبير', auto: 'تلقائي', length: 'الطول',

    indent_2: 'مسافتان', indent_4: '4 مسافات', indent_tab: 'Tab', minify: 'ضغط', sort_keys: 'ترتيب المفاتيح', relaxed: 'إصلاح الأخطاء الشائعة',
    json_placeholder: 'الصق JSON هنا', formatted: 'منسّق', tree: 'شجرة', query: 'استعلام',
    n_items: '{n} عنصر', tree_truncated: 'الشجرة مقطوعة: العُقد كثيرة جدًا للعرض.', query_invalid: 'هذا المسار غير صالح. جرّب $.owner.login أو $.tags[0].',
    line_col: 'السطر {line}، العمود {col}', show_me: 'أرني', json_valid: 'JSON صالح', json_repaired: 'صالح بعد الإصلاح',
    json_stats: '{keys} مفتاح، {values} قيمة، العمق {depth}', dup_key: 'مفتاح مكرر "{key}" في السطر {line}',
    json_err_comment: 'التعليقات غير مسموحة في JSON', json_err_unexpected_end: 'النص ينتهي مبكرًا',
    json_err_unexpected_char: '{ch} غير متوقع', json_err_expected: 'كان متوقعًا {what} لكن وُجد {ch}',
    json_err_trailing_comma: 'فاصلة زائدة قبل القوس الختامي', json_err_unclosed: 'هذا الـ {what} لم يُغلق',
    json_err_bad_escape: 'هروب غير صالح \\{esc}', json_err_control_char: 'محرف تحكم خام داخل نص؛ استخدم الهروب',
    json_err_bad_number: 'هذا الرقم غير مكتوب بطريقة JSON', json_err_empty: 'لا شيء لقراءته بعد', json_err_trailing: 'نص زائد بعد JSON: {ch}',

    side_by_side: 'جنبًا إلى جنب', patch: 'رقعة', ignore_ws: 'تجاهل المسافات', ignore_case: 'تجاهل حالة الأحرف', as_json: 'قارن كـ JSON',
    original: 'الأصلي', changed: 'المعدّل', diff_empty: 'الصق نصين لمقارنتهما.', identical: 'النصان متطابقان.',
    lines_changed: 'أسطر',

    decode: 'فك', create: 'إنشاء', token: 'الرمز', header: 'الترويسة', payload: 'الحمولة', claims: 'المطالبات',
    verify_sig: 'تحقق من التوقيع', secret: 'السر', secret_b64: 'السر بصيغة Base64', jwt_secret_note: 'يبقى السر على هذا الجهاز ولا يُحفظ أبدًا.',
    add_exp: 'ينتهي بعد ساعة', signed_token: 'الرمز الموقّع', sig_valid: 'تم التحقق من التوقيع', sig_invalid: 'التوقيع غير مطابق',
    sig_unsupported: '{alg} يحتاج مفتاحًا عامًا؛ يمكن هنا التحقق من HMAC فقط (HS256 وHS384 وHS512)', sig_error: 'تعذّر التحقق من التوقيع',
    need_secret: 'أدخل سرًا لتوقيع الرمز.',
    jwt_err_empty: 'الصق رمزًا لفكه', jwt_err_segments: 'يتكون JWT من 3 أجزاء تفصلها نقاط؛ هذا فيه {n}',
    jwt_err_jwe: 'هذا رمز مشفّر (JWE)؛ لا يمكن قراءة محتواه دون المفتاح',
    jwt_err_header_b64: 'الترويسة ليست Base64URL صالحًا', jwt_err_header_json: 'الترويسة ليست JSON صالحًا',
    jwt_err_payload_b64: 'الحمولة ليست Base64URL صالحًا', jwt_err_payload_json: 'الحمولة ليست JSON صالحًا',
    jwt_expired: 'منتهي {when}', jwt_valid_until: 'صالح، ينتهي {when}', jwt_not_yet: 'غير صالح بعد، يبدأ {when}', jwt_no_exp: 'دون انتهاء',
    claim_iss: 'المُصدر', claim_sub: 'الموضوع', claim_aud: 'الجمهور', claim_exp: 'الانتهاء', claim_nbf: 'ليس قبل', claim_iat: 'صدر في',
    claim_jti: 'معرّف الرمز', claim_scope: 'النطاقات', claim_azp: 'الطرف المخوّل', claim_name: 'الاسم', claim_email: 'البريد',
    claim_auth_time: 'وقت الدخول', claim_nonce: 'Nonce', claim_roles: 'الأدوار', no_claims: 'لا مطالبات',

    flag_g: 'عام: كل المطابقات', flag_i: 'تجاهل حالة الأحرف', flag_m: 'متعدد الأسطر: ^ و$ عند كل سطر',
    flag_s: 'النقطة تشمل السطر الجديد', flag_u: 'يونيكود', flag_y: 'لاصق', flag_d: 'مواضع المجموعات',
    pattern_library: 'أنماط شائعة', lib_email: 'بريد إلكتروني', lib_url: 'رابط', lib_ipv4: 'IPv4', lib_uuid: 'UUID', lib_date: 'تاريخ ISO',
    lib_hex: 'لون ست عشري', lib_semver: 'إصدار (semver)', lib_phone: 'رقم هاتف',
    test_text: 'نص التجربة', matches: 'المطابقات', match_list: 'قائمة المطابقات', cheatsheet: 'ورقة مرجعية',
    cs_any: 'أي محرف عدا السطر الجديد', cs_classes: 'رقم، محرف كلمة، مسافة', cs_negated: 'ليس رقمًا، ولا محرف كلمة، ولا مسافة',
    cs_set: 'محرف واحد من مجموعة', cs_anchors: 'البداية، النهاية، حد الكلمة', cs_quant: 'صفر أو أكثر، واحد أو أكثر، اختياري، بين 2 و5',
    cs_lazy: 'أقل عدد ممكن', cs_groups: 'مجموعات ملتقِطة وغير ملتقِطة', cs_named: 'مجموعة مسمّاة', cs_backref: 'نفس نص المجموعة مرة أخرى',
    cs_look: 'يتبعه، لا يتبعه', cs_lookbehind: 'يسبقه، لا يسبقه', cs_alt: 'هذا أو ذاك', cs_replace: 'في الاستبدال: المجموعة 1، مجموعة مسمّاة، المطابقة كلها',
    regex_sample: 'راسل ada@example.com أو grace.hopper@navy.mil قبل 2026-12-31.\nيصدر الإصدار v2.4.1 في 2027-01-15، باللون #7c5cff.\nالخادم 192.168.1.20 يجيب على https://devknife.dev/api.',
    regex_empty: 'اكتب نمطًا للبدء.', regex_timeout: 'استغرق النمط وقتًا طويلًا فأُوقف. ربما يتراجع بشكل كارثي.',
    no_text: 'أضف نصًا للتجربة.', n_matches: 'المطابقات: {n}', no_matches: 'لا مطابقات', empty_match: 'مطابقة فارغة',

    url_encoding: 'URL', html_entities: 'كيانات HTML', url_inspector: 'فاحص الروابط', plain_text: 'نص عادي', type_or_paste: 'اكتب أو الصق هنا',
    encoded: 'مرمّز', url_encoded: 'مرمّز للرابط', urlsafe: 'آمن للروابط', full_url: 'ترميز رابط كامل', plus_spaces: 'المسافات كـ +',
    non_ascii: 'رمّز غير ASCII أيضًا', spaced: 'مسافات بين البايتات', binary_note: 'بيانات ثنائية، {n} بايت: {hex}',
    url_partial: 'بعض التسلسلات مشوّهة؛ تُركت كما هي.',
    enc_err_b64_chars: 'هذا ليس Base64: فيه محارف خارج الأبجدية', enc_err_b64_length: 'طول Base64 خاطئ؛ تنقصه محارف',
    enc_err_hex_chars: 'الست عشري يحوي فقط 0-9 وa-f', enc_err_hex_length: 'الست عشري يحتاج عددًا زوجيًا من الخانات', enc_err_url_invalid: 'هذا ليس رابطًا كاملًا',
    query_params: 'معاملات الاستعلام ({n})', no_params: 'لا معاملات استعلام',
    u_protocol: 'البروتوكول', u_user: 'المستخدم', u_password: 'كلمة المرور', u_host: 'المضيف', u_port: 'المنفذ', u_path: 'المسار', u_hash: 'الجزء', u_origin: 'الأصل',

    now_unix: 'ثواني Unix', now_ms: 'ميلي ثواني Unix', local_zone: 'منطقتك الزمنية', now: 'الآن', time_zones: 'المناطق الزمنية',
    add_zone: 'أضف منطقة، مثل Asia/Tokyo', bad_zone: 'منطقة زمنية غير معروفة',
    time_err_empty: 'اكتب طابعًا زمنيًا أو تاريخًا', time_err_range: 'هذا التاريخ خارج النطاق', time_err_unknown: 'تعذّرت قراءة هذا كتاريخ أو طابع زمني',
    read_as_s: 'قُرئ بالثواني', read_as_ms: 'قُرئ بالميلي ثانية', read_as_us: 'قُرئ بالميكروثانية', read_as_ns: 'قُرئ بالنانوثانية',
    read_as_date: 'قُرئ كتاريخ', read_as_now: 'الوقت الحالي',
    unix_s: 'Unix (ث)', unix_ms: 'Unix (مث)', iso_local: 'ISO مع الإزاحة', local_time: 'الوقت المحلي', relative: 'نسبي', day_week: 'اليوم والأسبوع', day_n: 'اليوم {n}',

    f_minute: 'الدقيقة', f_hour: 'الساعة', f_dom: 'يوم الشهر', f_month: 'الشهر', f_dow: 'يوم الأسبوع',
    next_runs: 'مواعيد التشغيل القادمة', fields: 'الحقول', never_runs: 'هذه الجدولة لا تعمل أبدًا.',
    cron_err_empty: 'اكتب تعبير cron', cron_err_reboot: '@reboot يعمل عند الإقلاع، وليس وفق جدول',
    cron_err_macro: 'اختصار غير معروف {token}', cron_err_fields: 'يحتاج cron إلى 5 حقول؛ هنا {n}',
    cron_err_bad_value: '{field}: "{token}" غير صالح', cron_err_range: '{field}: {value} خارج {min}–{max}',
    cron_err_bad_step: 'الخطوة يجب أن تكون عددًا صحيحًا أكبر من 0', cron_err_reversed: 'النطاق يجب أن يبدأ من الأصغر إلى الأكبر',
    cron_err_unsupported: '{token} غير مدعوم في cron القياسي',

    hmac_key: 'مفتاح HMAC (اختياري)', uppercase: 'أحرف كبيرة', digests: 'البصمات', compare_hash: 'الصق بصمة للمقارنة',
    hash_match: 'يطابق {algo}', hash_nomatch: 'لا بصمة مطابقة',

    how_many: 'كم', no_hyphens: 'دون شرطات', uuid_versions: 'الإصدار 4 عشوائي؛ الإصدار 7 يبدأ بالوقت فيمكن ترتيبه.',
    password: 'كلمة المرور', no_ambiguous: 'تجنّب المتشابهات (0 O l 1)', hex_token: 'رمز ست عشري', uuid_inspector: 'فاحص UUID',
    strength_weak: 'ضعيفة', strength_fair: 'مقبولة', strength_strong: 'قوية', strength_very_strong: 'قوية جدًا',
    uuid_invalid: 'هذا ليس UUID', canonical: 'الصيغة القياسية', version: 'الإصدار', uuid_nil: 'UUID صفري (كله أصفار)', uuid_max: 'UUID أقصى (كله آحاد)',
    variant: 'المتغير', variant_ncs: 'NCS (قديم)', variant_rfc: 'RFC 9562', variant_microsoft: 'Microsoft', variant_future: 'محجوز',
    created: 'أُنشئ', node: 'العقدة',

    pick_color: 'اللون', contrast: 'التباين', text_color: 'النص', background: 'الخلفية',
    contrast_big: 'عنوان كبير', contrast_small: 'يجب أن يبقى النص العادي سهل القراءة على هذه الخلفية.',
    scale: 'تدرج الدرجات', click_copy: 'انقر على درجة لنسخها', bad_color: 'لون غير مفهوم',

    twos: 'المتمم الثنائي', num_err_empty: 'اكتب رقمًا', num_err_digits: 'فقط الخانات الصالحة في الأساس {base}',
    decimal: 'عشري', hexadecimal: 'ست عشري', octal: 'ثماني', binary: 'ثنائي', bit_length: 'البتات', character: 'المحرف', does_not_fit: 'لا يتسع',

    op_sort: 'رتّب الأسطر', op_unique: 'احذف المكرر', op_reverse: 'اعكس الأسطر', op_trim: 'قصّ المسافات', op_noblank: 'احذف الأسطر الفارغة',
    text_counts: 'المحارف {chars} · الكلمات {words} · الأسطر {lines} · البايتات {bytes}'
  };

  const STRINGS = { en: en, fr: fr, ar: ar };
  let current = 'en';

  function setLang(code) { current = STRINGS[code] ? code : 'en'; return current; }
  function lang() { return current; }

  function t(key, params) {
    let s = STRINGS[current][key];
    if (s == null) s = en[key];
    if (s == null) return key;
    if (params) s = s.replace(/\{(\w+)\}/g, function (m, k) { return params[k] == null ? '' : String(params[k]); });
    return s;
  }

  return { t: t, lang: lang, setLang: setLang, LANGS: LANGS, STRINGS: STRINGS };
});
