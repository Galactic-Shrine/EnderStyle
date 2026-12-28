<?php declare(strict_types=1);
/** Standalone EnderStyle/Odyssey compatibility fixture. No framework or site bootstrap. */
use GalacticShrine\Odyssey\Environment\Environment;
use GalacticShrine\Odyssey\Loader\FilesystemLoader;

if (PHP_SAPI !== 'cli' || $argc !== 3 || !in_array($argv[2], ['--write','--check'], true)) {
    fwrite(STDERR,"Usage: php Scripts/recette-odyssey.php <local-odyssey-source-root> --write|--check\n"); exit(2);
}
try {
    if (PHP_VERSION_ID < 80400) throw new RuntimeException('PHP 8.4+ required.');
    $odyssey = realpath($argv[1]);
    if ($odyssey === false || !is_file($odyssey.'/composer.json') || !is_dir($odyssey.'/src')) throw new RuntimeException('Expected Odyssey source root.');
    $metadata = json_decode(file_get_contents($odyssey.'/composer.json'), true, 16, JSON_THROW_ON_ERROR);
    if (($metadata['name'] ?? '') !== 'galactic-shrine/odyssey') throw new RuntimeException('Wrong template engine.');
    $src=realpath($odyssey.'/src');
    spl_autoload_register(static function(string $class) use ($src):void{
        $prefix='GalacticShrine\\Odyssey\\';
        if (!str_starts_with($class,$prefix)) return;
        $relative=substr($class,strlen($prefix));
        if(!preg_match('/\A[A-Za-z_][A-Za-z0-9_]*(?:\\\\[A-Za-z_][A-Za-z0-9_]*)*\z/',$relative))throw new RuntimeException('Invalid class name.');
        $path=realpath($src.DIRECTORY_SEPARATOR.str_replace('\\',DIRECTORY_SEPARATOR,$relative).'.php');
        if($path===false || !str_starts_with($path,$src.DIRECTORY_SEPARATOR) || !is_file($path)) return;
        require $path;
    });
    $env=new Environment(new FilesystemLoader(dirname(__DIR__).'/Demo/Odyssey'));
    $context=[
        'theme'=>'dark','title'=>'Odyssey × EnderStyle',
        'introduction'=>'Un modèle de page, des composants réutilisables et une feuille de style indépendante.',
        'modules'=>[
            ['name'=>'Grille','description'=>'Disposition responsive à douze colonnes.','ready'=>true],
            ['name'=>'Formulaires','description'=>'Contrôles HTML natifs, thèmes et accessibilité.','ready'=>true],
            ['name'=>'Documentation','description'=>'Exemples et références des classes.','ready'=>false],
        ]
    ];
    $html=$env->Render('page.odyssey',$context);
    if(substr_count($html,'class="es-card es-span-md-4"')!==3 || substr_count($html,'es-badge--success')!==2 ||
        substr_count($html,'es-badge--warning')!==1 || !str_contains($html,'../Dist/Css/EnderStyle.css'))
        throw new RuntimeException('Template output mismatch.');
    // Render a separate hostile synthetic title and ensure default autoescape is preserved.
    $unsafe=$context;$unsafe['modules'][0]['name']='<script>alert("fixture")</script>';
    $escaped=$env->Render('page.odyssey',$unsafe);
    if(str_contains($escaped,'<script>alert(')||!str_contains($escaped,'&lt;script&gt;')) throw new RuntimeException('Autoescaping regression.');
    $target=dirname(__DIR__).'/Demo/odyssey.html';
    if($argv[2]==='--write'){
        if(is_link($target))throw new RuntimeException('Refusing output link.');
        if(file_put_contents($target,$html)===false)throw new RuntimeException('Could not write fixture.');
    }elseif(!is_file($target)||file_get_contents($target)!==$html)throw new RuntimeException('Generated fixture differs, explicit --write required.');
    echo "ODYSSEY_ENDERSTYLE_OK: 3 cards, conditional badges, autoescape, independent assets.\n";
} catch(Throwable $e){fwrite(STDERR,"ODYSSEY_RECIPE_REFUSED: ".$e->getMessage()."\n");exit(1);}