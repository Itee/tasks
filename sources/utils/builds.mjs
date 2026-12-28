import commonjs    from '@rollup/plugin-commonjs'
import nodeResolve from '@rollup/plugin-node-resolve'
import figlet      from 'figlet'
import {
    basename,
    join
}                  from 'node:path'
import replace     from 'rollup-plugin-re'
import { red }     from './colors.mjs'
import { log }     from './loggings.mjs'
import {
    getPrettyPackageName,
    getPrettyPackageVersion,
    getUnscopedPackageName,
    packageAuthor,
    packageBuildsDirectory,
    packageDescription,
    packageLicense,
    packageSourcesDirectory
}                  from './packages.mjs'


function convertBannerIntoComment( banner ) {

    let bannerCommented = '/**\n'
    bannerCommented += ' * '
    bannerCommented += banner.replaceAll( '\n', '\n * ' )
    bannerCommented += '\n'
    bannerCommented += ` * @desc    ${ packageDescription }\n`
    bannerCommented += ` * @author  [${ packageAuthor.name }]{@link ${ packageAuthor.url }}\n`
    bannerCommented += ` * @license [${ packageLicense }]{@link https://opensource.org/licenses}\n`
    bannerCommented += ' * \n'
    bannerCommented += ' */'

    return bannerCommented

}

function computeBannerFor() {

    const packageName    = getPrettyPackageName( '.' )
    const packageVersion = getPrettyPackageVersion()
    const figletText     = `${ packageName } ${ packageVersion } - EsModule`
    const figletOptions  = {
        font:             'Tmplr',
        horizontalLayout: 'default',
        verticalLayout:   'default',
        whitespaceBreak:  true,
    }
    const figText        = figlet.textSync( figletText, figletOptions )

    return convertBannerIntoComment( figText )

}

function assignPlugins( pluginMap, keepOnBuild = false ) {

    let plugins = []

    if ( 'replace' in pluginMap ) {
        let pluginConfig = pluginMap[ 'replace' ]
        if ( !pluginConfig ) {
            pluginConfig = {
                defines: {
                    IS_KEEP_ON_BUILD:     keepOnBuild,
                    IS_BACKEND_SPECIFIC:  true,
                    IS_FRONTEND_SPECIFIC: true,
                }
            }
        }

        plugins.push( replace( pluginConfig ) )
    }

    if ( 'commonjs' in pluginMap ) {
        let pluginConfig = pluginMap[ 'commonjs' ]
        if ( !pluginConfig ) {
            pluginConfig = {
                include: 'node_modules/**'
            }
        }

        plugins.push( commonjs( pluginConfig ) )
    }

    if ( 'nodeResolve' in pluginMap ) {
        let pluginConfig = pluginMap[ 'nodeResolve' ]
        if ( !pluginConfig ) {
            pluginConfig = {
                preferBuiltins: true
            }
        }

        plugins.push( nodeResolve( pluginConfig ) )
    }

    return plugins

}

/**
 * @description Creates the rollup configuration used to build a package.
 *
 * Since the ESM-only builds step, a package produces a single artifact :
 * `builds/<name>.js`, bundled as an ESModule with a sourcemap.
 *
 * The `--keep` flag is orthogonal to the `#if` metatags mechanism handled by
 * rollup-plugin-re : falsy defines remove their `// #if IS_... // #endif`
 * blocks from the bundle. `IS_KEEP_ON_BUILD` defaults to false (benchmarks
 * variants are stripped) and is set to true when `--keep` is passed, which
 * keeps those blocks inside the artifact.
 *
 * @generator
 * @param options
 * @return {Array.<json>} An array with a single rollup configuration
 */
function createRollupConfigs( options = {} ) {

    const input       = options.input || join( packageSourcesDirectory, `${ getUnscopedPackageName() }.js` )
    const output      = options.output || packageBuildsDirectory
    const treeshake   = options.treeshake || true
    const externalMap = options.externalMap || {}
    const pluginMap   = options.pluginMap || {
        replace:     null,
        commonjs:    null,
        nodeResolve: null,
    }

    const fileName    = basename( input, '.js' )
    const keepOnBuild = process.argv.includes( '--keep' )

    const config = {
        input:    input,
        external: externalMap[ 'esm' ] || [],
        plugins:  assignPlugins( pluginMap, keepOnBuild ),
        onwarn:   ( {
            loc,
            frame,
            message
        } ) => {

            // Ignore some errors
            if ( message.includes( 'Circular dependency' ) ) { return }

            let errorMessage = ( loc )
                               ? `/!\\ ${ loc.file } (${ loc.line }:${ loc.column }) ${ frame } ${ message }\n`
                               : `/!\\ ${ message }\n`

            log( red( errorMessage ) )

        },
        treeshake: treeshake,
        output:    {
            // core options
            file:    join( output, `${ fileName }.js` ),
            format:  'esm',

            // advanced options
            banner:    computeBannerFor(),
            sourcemap: true,
            interop:   'auto',

            // danger zone
            exports: 'auto',
            indent:  '\t',
            strict:  true
        }
    }

    return [ config ]

}


export {
    createRollupConfigs,
}