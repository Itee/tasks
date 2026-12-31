import { spawn }      from 'node:child_process'
import { existsSync } from 'node:fs'
import {
    basename,
    join
}                     from 'node:path'
import {
    red,
    yellow
}                     from '../../utils/colors.mjs'
import {
    log,
    logLoadingTask
}                     from '../../utils/loggings.mjs'
import {
    getUnscopedPackageName,
    iteePackageNodeModulesDirectory,
    packageNodeModulesDirectory,
    packageRootDirectory,
    packageTestsUnitsDirectory
}                     from '../../utils/packages.mjs'

logLoadingTask( import.meta.filename )

/**
 * @description Will resolve a package binary path from the consumer node_modules, falling back to the tasks own node_modules
 */
function resolvePackageBin( packageName, binPath ) {

    const consumerBinPath = join( packageNodeModulesDirectory, packageName, binPath )
    if ( existsSync( consumerBinPath ) ) {
        return consumerBinPath
    }

    return join( iteePackageNodeModulesDirectory, packageName, binPath )

}

/**
 * @description Will run unit tests with code coverage (c8), and create lcov, html and json reports under `.reports/coverage` folder
 */
const runCoverageTask                   = ( done ) => {

    const testsPath = join( packageTestsUnitsDirectory, `/${ getUnscopedPackageName() }.units.mjs` )
    if ( !existsSync( testsPath ) ) {
        log( yellow( `${ testsPath } does not exist, skip coverage...` ) )
        done()
        return
    }

    const c8Path          = resolvePackageBin( 'c8', 'bin/c8.js' )
    const mochaPath       = resolvePackageBin( 'mocha', 'bin/mocha.js' )

    if ( !existsSync( c8Path ) || !existsSync( mochaPath ) ) {
        log( yellow( 'c8 or mocha not found in node_modules, skip coverage...' ) )
        done()
        return
    }

    const reportDirectory = join( packageRootDirectory, '.reports', 'coverage' )

    const coverage = spawn(
        'node',
        [
            c8Path,
            '--reporter=lcov',
            '--reporter=html',
            '--reporter=json',
            `--report-dir=${ reportDirectory }`,
            'node',
            mochaPath,
            testsPath
        ],
        { stdio: 'inherit' }
    )
    coverage.on( 'close', ( code ) => {

        ( code === 0 )
        ? done()
        : done( red( `c8 exited with code ${ code }` ) )

    } )

}
runCoverageTask.displayName = basename( import.meta.filename, '.task.mjs' )
runCoverageTask.description = 'Will run unit tests with code coverage (c8), and create lcov, html and json reports under `.reports/coverage` folder'
runCoverageTask.flags       = null

export { runCoverageTask }